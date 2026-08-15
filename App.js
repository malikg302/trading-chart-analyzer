import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  StyleSheet,
  SafeAreaView,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Button,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { MaterialIcons, FontAwesome5 } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

const TradingChartAnalyzerApp = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [currentTab, setCurrentTab] = useState('home');
  const chatEndRef = useRef(null);

  // Request permissions on mount
  useEffect(() => {
    (async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissions();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'We need access to your photos to analyze charts');
      }
    })();
  }, []);

  // Pick image from gallery
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled) {
        const uri = result.assets[0].uri;
        setUploadedImage(uri);
        setImagePreview(result.assets[0].fileName || 'Chart.jpg');
        setMessages([]);
        setAnalysis(null);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image: ' + error.message);
    }
  };

  // Take photo with camera
  const takePhoto = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
      });

      if (!result.canceled) {
        const uri = result.assets[0].uri;
        setUploadedImage(uri);
        setImagePreview('chart_' + Date.now() + '.jpg');
        setMessages([]);
        setAnalysis(null);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo: ' + error.message);
    }
  };

  // Convert image to base64
  const imageToBase64 = async (uri) => {
    try {
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return base64;
    } catch (error) {
      throw error;
    }
  };

  // Analyze chart
  const analyzeChart = async () => {
    if (!uploadedImage) {
      Alert.alert('Error', 'Please upload a chart first');
      return;
    }

    setAnalyzing(true);

    try {
      const base64 = await imageToBase64(uploadedImage);

      const comprehensivePrompt = `You are an EXPERT TRADING ANALYST and CHART PATTERN RECOGNITION SPECIALIST. Analyze this chart with MAXIMUM PRECISION.

ANALYZE AND PROVIDE:

1. CHART PATTERNS (All types: Doji, Hammer, Engulfing, Head & Shoulders, Double Top/Bottom, Cup & Handle, Butterfly, Gartley, Cypher, etc.)
   - Pattern Name | Type (Basic/Intermediate/Advanced) | Confidence % | Signal (Bullish/Bearish)

2. SUPPORT & RESISTANCE LEVELS
   - Major Support: [EXACT PRICE]
   - Major Resistance: [EXACT PRICE]
   - Additional levels with prices

3. TREND ANALYSIS
   - Current Trend: [Uptrend/Downtrend/Sideways]
   - Strength: [Strong/Moderate/Weak]
   - Market Structure: [Higher High/Low or Lower High/Low]

4. TECHNICAL INDICATORS (Analyze all visible)
   - SMA (20, 50, 200): [Values]
   - RSI: [Value] (Overbought/Oversold/Neutral)
   - MACD: [Status]
   - Bollinger Bands: [Position]
   - Stochastic: [Values]
   - ATR: [Value]
   - Volume: [Analysis]

5. TRADING STRATEGIES SIGNALS
   - Multi-Indicator: [Signal]
   - RSI Divergence: [Signal]
   - MACD Crossover: [Signal]
   - Bollinger Squeeze: [Signal]
   - ADX Trend: [Signal]
   - Stochastic RSI: [Signal]

6. MARKET STRUCTURE (SMC/ICT)
   - Order Blocks: [Locations]
   - Liquidity Zones: [Prices]
   - Fair Value Gaps: [Ranges]

7. EXACT TRADING SETUP
   📌 ENTRY: [EXACT PRICE]
   📈 TP1: [EXACT PRICE]
   📈 TP2: [EXACT PRICE]
   📈 TP3: [EXACT PRICE]
   🛑 STOP LOSS: [EXACT PRICE]
   ⚖️ RISK/REWARD: [RATIO]
   ⭐ CONFIDENCE: [%]

8. PATTERN CONFIRMATION
   - Completion Probability: [%]
   - Confirmation Signals: [List]
   - Volume Status: [Analysis]

9. TREND CONTINUATION
   - Continuation Probability: [%]
   - Reversal Probability: [%]
   - Target Price: [EXACT PRICE]

10. TIMEFRAME RECOMMENDATION
    - Best TF: [Timeframe]
    - Scalping: [Yes/No]
    - Day Trading: [Yes/No]
    - Swing Trading: [Yes/No]

11. OVERALL QUALITY
    - Confidence: [%]
    - Risk/Reward: [Ratio]
    - Setup Rating: [1-10]

Be specific, use exact prices, and provide professional analysis.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 3000,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/jpeg',
                    data: base64,
                  },
                },
                {
                  type: 'text',
                  text: comprehensivePrompt,
                },
              ],
            },
          ],
        }),
      });

      const data = await response.json();
      if (data.content && data.content[0]) {
        const analysisText = data.content[0].text;
        setAnalysis(analysisText);
        setMessages([
          {
            id: Date.now(),
            type: 'assistant',
            content: analysisText,
            isInitial: true,
          },
        ]);
        setShowAnalysis(true);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze chart: ' + error.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Send chat message
  const sendMessage = async () => {
    if (!input.trim() || !uploadedImage) return;

    const userMsg = {
      id: Date.now(),
      type: 'user',
      content: input,
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setAnalyzing(true);

    try {
      const conversationHistory = messages.map(msg => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content,
      }));

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 2000,
          system: `You are an expert trading analyst. You have analyzed a chart. Answer follow-up questions with specific price levels and trading advice.`,
          messages: [
            ...conversationHistory,
            {
              role: 'user',
              content: input,
            },
          ],
        }),
      });

      const data = await response.json();
      if (data.content && data.content[0]) {
        setMessages(prev => [...prev, {
          id: Date.now(),
          type: 'assistant',
          content: data.content[0].text,
        }]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to send message: ' + error.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Home Tab
  const HomeTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.headerContainer}>
        <MaterialIcons name="insert-chart" size={40} color="#06b6d4" />
        <Text style={styles.mainTitle}>Trading Chart Analyzer</Text>
        <Text style={styles.subtitle}>AI-Powered Trading Analysis</Text>
      </View>

      {!uploadedImage ? (
        <>
          <View style={styles.uploadBox}>
            <MaterialIcons name="cloud-upload" size={48} color="#06b6d4" />
            <Text style={styles.uploadTitle}>Upload Chart Screenshot</Text>
            <Text style={styles.uploadSubtitle}>or take a photo</Text>
          </View>

          <TouchableOpacity style={styles.primaryButton} onPress={pickImage}>
            <MaterialIcons name="photo-library" size={24} color="white" />
            <Text style={styles.buttonText}>Gallery</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.primaryButton, { backgroundColor: '#8b5cf6' }]} onPress={takePhoto}>
            <MaterialIcons name="camera-alt" size={24} color="white" />
            <Text style={styles.buttonText}>Camera</Text>
          </TouchableOpacity>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>🤖 Bot Features:</Text>
            <Text style={styles.infoText}>✓ 30+ Chart Patterns</Text>
            <Text style={styles.infoText}>✓ 25+ Technical Indicators</Text>
            <Text style={styles.infoText}>✓ 6 Trading Strategies</Text>
            <Text style={styles.infoText}>✓ Exact Entry/Exit Points</Text>
            <Text style={styles.infoText}>✓ Risk/Reward Analysis</Text>
            <Text style={styles.infoText}>✓ Market Structure (SMC)</Text>
          </View>

          <View style={[styles.infoBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderColor: '#10b981' }]}>
            <Text style={styles.infoTitle}>✅ Supported Charts:</Text>
            <Text style={styles.infoText}>TradingView • MT4/MT5</Text>
            <Text style={styles.infoText}>All Timeframes • All Instruments</Text>
            <Text style={styles.infoText}>Forex • Stocks • Crypto</Text>
          </View>
        </>
      ) : (
        <>
          <View style={styles.imageContainer}>
            <Image source={{ uri: uploadedImage }} style={styles.uploadedImage} />
          </View>

          <View style={styles.chartInfoBox}>
            <Text style={styles.chartInfoTitle}>✓ Chart Uploaded</Text>
            <Text style={styles.chartInfoSubtitle}>{imagePreview}</Text>
          </View>

          {messages.length === 0 && (
            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: '#06b6d4' }]}
              onPress={analyzeChart}
              disabled={analyzing}
            >
              {analyzing ? (
                <ActivityIndicator color="white" />
              ) : (
                <MaterialIcons name="analytics" size={24} color="white" />
              )}
              <Text style={styles.buttonText}>
                {analyzing ? 'Analyzing...' : 'ANALYZE CHART'}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.secondaryButton} onPress={pickImage}>
            <Text style={styles.secondaryButtonText}>📤 Change Chart</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );

  // Analysis Tab
  const AnalysisTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {analysis && (
        <View style={styles.analysisBox}>
          <Text style={styles.analysisTitle}>📊 CHART ANALYSIS</Text>
          <Text style={styles.analysisText}>{analysis}</Text>
        </View>
      )}
      {!analysis && messages.length === 0 && (
        <View style={styles.emptyState}>
          <MaterialIcons name="info" size={48} color="#64748b" />
          <Text style={styles.emptyText}>Upload and analyze a chart to see results</Text>
        </View>
      )}
    </ScrollView>
  );

  // Chat Tab
  const ChatTab = () => (
    <View style={styles.chatContainer}>
      <ScrollView style={styles.messagesList} showsVerticalScrollIndicator={false}>
        {messages.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialIcons name="chat-bubble-outline" size={48} color="#64748b" />
            <Text style={styles.emptyText}>Send a message to chat with AI</Text>
          </View>
        )}

        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.message,
              msg.type === 'user' ? styles.userMessage : styles.botMessage,
            ]}
          >
            <Text style={msg.type === 'user' ? styles.userMessageText : styles.botMessageText}>
              {msg.content.substring(0, 500)}
              {msg.content.length > 500 ? '...' : ''}
            </Text>
          </View>
        ))}

        {analyzing && (
          <View style={styles.typingIndicator}>
            <ActivityIndicator color="#06b6d4" />
            <Text style={styles.typingText}>AI is thinking...</Text>
          </View>
        )}
        <View ref={chatEndRef} />
      </ScrollView>

      {uploadedImage && (
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Ask about patterns, entry, strategies..."
            placeholderTextColor="#94a3b8"
            value={input}
            onChangeText={setInput}
            editable={!analyzing}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, input.trim() && !analyzing ? {} : { opacity: 0.5 }]}
            onPress={sendMessage}
            disabled={!input.trim() || analyzing}
          >
            <MaterialIcons name="send" size={24} color="white" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // Info Tab
  const InfoTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>📊 Chart Patterns (30+)</Text>
        <Text style={styles.sectionContent}>
          BASIC: Doji, Hammer, Inverted Hammer, Shooting Star, Hanging Man, Spinning Top
        </Text>
        <Text style={styles.sectionContent}>
          INTERMEDIATE: Engulfing, Harami, Three Line Strike, Triangle, Flag, Pennant, Wedge
        </Text>
        <Text style={styles.sectionContent}>
          ADVANCED: Head & Shoulders, Double Top/Bottom, Cup & Handle, Butterfly, Gartley, Cypher
        </Text>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>📈 Technical Indicators (25+)</Text>
        <Text style={styles.sectionContent}>
          Trend: SMA, EMA, WMA, ADX, Ichimoku
        </Text>
        <Text style={styles.sectionContent}>
          Momentum: RSI, MACD, Stochastic, CCI, Momentum, Awesome Oscillator
        </Text>
        <Text style={styles.sectionContent}>
          Volatility: Bollinger Bands, ATR, Keltner
        </Text>
        <Text style={styles.sectionContent}>
          Volume: OBV, VPT, MFI, Volume Profile
        </Text>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>⚙️ Trading Strategies (6)</Text>
        <Text style={styles.sectionContent}>
          1. Multi-Indicator Confirmation{'\n'}
          2. RSI Divergence{'\n'}
          3. MACD Crossover{'\n'}
          4. Bollinger Band Squeeze{'\n'}
          5. ADX Trend Strength{'\n'}
          6. Stochastic RSI
        </Text>
      </View>

      <View style={[styles.infoSection, { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' }]}>
        <Text style={styles.sectionTitle}>⚠️ Disclaimer</Text>
        <Text style={styles.sectionContent}>
          Educational use only • Test on demo first • Use proper risk management • Never risk more than 2% per trade
        </Text>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Trading Bot</Text>
        <Text style={styles.headerSubtext}>AI Chart Analyzer</Text>
      </View>

      {/* Tab Content */}
      {currentTab === 'home' && <HomeTab />}
      {currentTab === 'analysis' && <AnalysisTab />}
      {currentTab === 'chat' && <ChatTab />}
      {currentTab === 'info' && <InfoTab />}

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navButton, currentTab === 'home' && styles.navButtonActive]}
          onPress={() => setCurrentTab('home')}
        >
          <MaterialIcons
            name="home"
            size={24}
            color={currentTab === 'home' ? '#06b6d4' : '#94a3b8'}
          />
          <Text style={[styles.navText, currentTab === 'home' && styles.navTextActive]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, currentTab === 'analysis' && styles.navButtonActive]}
          onPress={() => setCurrentTab('analysis')}
        >
          <MaterialIcons
            name="analytics"
            size={24}
            color={currentTab === 'analysis' ? '#06b6d4' : '#94a3b8'}
          />
          <Text style={[styles.navText, currentTab === 'analysis' && styles.navTextActive]}>
            Analysis
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, currentTab === 'chat' && styles.navButtonActive]}
          onPress={() => setCurrentTab('chat')}
        >
          <MaterialIcons
            name="chat"
            size={24}
            color={currentTab === 'chat' ? '#06b6d4' : '#94a3b8'}
          />
          <Text style={[styles.navText, currentTab === 'chat' && styles.navTextActive]}>
            Chat
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, currentTab === 'info' && styles.navButtonActive]}
          onPress={() => setCurrentTab('info')}
        >
          <MaterialIcons
            name="info"
            size={24}
            color={currentTab === 'info' ? '#06b6d4' : '#94a3b8'}
          />
          <Text style={[styles.navText, currentTab === 'info' && styles.navTextActive]}>
            Info
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  headerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  headerSubtext: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 12,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  uploadBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#06b6d4',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(6, 182, 212, 0.05)',
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e2e8f0',
    marginTop: 12,
  },
  uploadSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  secondaryButton: {
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryButtonText: {
    color: '#e2e8f0',
    fontWeight: '600',
    fontSize: 14,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
  infoBox: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#cbd5e1',
    marginVertical: 2,
  },
  imageContainer: {
    width: '100%',
    height: 240,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#1e293b',
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  chartInfoBox: {
    backgroundColor: '#0ea5e9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  chartInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'white',
  },
  chartInfoSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  analysisBox: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 16,
  },
  analysisTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#06b6d4',
    marginBottom: 12,
  },
  analysisText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
  },
  chatContainer: {
    flex: 1,
    flexDirection: 'column',
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  message: {
    marginVertical: 6,
    maxWidth: '85%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#06b6d4',
  },
  userMessageText: {
    color: 'white',
    fontSize: 13,
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  botMessageText: {
    color: '#cbd5e1',
    fontSize: 13,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  typingText: {
    marginLeft: 8,
    color: '#94a3b8',
    fontSize: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#334155',
    backgroundColor: '#1e293b',
  },
  input: {
    flex: 1,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#e2e8f0',
    fontSize: 12,
    maxHeight: 100,
  },
  sendButton: {
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 12,
    textAlign: 'center',
  },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    backgroundColor: '#1e293b',
  },
  navButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonActive: {
    borderTopWidth: 2,
    borderTopColor: '#06b6d4',
  },
  navText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  navTextActive: {
    color: '#06b6d4',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#06b6d4',
    marginBottom: 8,
  },
  sectionContent: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
    marginVertical: 4,
  },
  infoSection: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
});

export default TradingChartAnalyzerApp;

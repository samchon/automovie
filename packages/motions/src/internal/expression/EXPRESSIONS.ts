import type { IExpression } from "./IExpression";
import type { IShown } from "./IShown";
import { eyesTurned } from "./eyesTurned";
import { pair } from "./pair";
import { shoulders } from "./shoulders";

/** A one-sided smile with closed lips. */
function smirk(
  leading: "Left" | "Right",
  other: "Left" | "Right",
  eye: "eyeWide" | "eyeSquint",
): IExpression {
  return {
    intensity: 0.7,
    times: [0.2, 1.2, 0.35],
    shows: {
      [`mouthSmile${leading}`]: 0.65,
      [`mouthDimple${leading}`]: 0.45,
      [`cheekSquint${leading}`]: 0.25,
      [`${eye}${other}`]: 0.15,
      mouthClose: 0.5,
    },
  };
}

/** A smile that reaches the eyes. */
const GENUINE: IExpression = {
  intensity: 0.75,
  times: [0.3, 1.5, 0.65],
  shows: { ...pair({ mouthSmile: 0.75, mouthDimple: 0.2 }), jawOpen: 0.12 },
  follow: {
    lag: 0.04,
    linger: 0.1,
    shows: pair({ cheekSquint: 0.65, eyeSquint: 0.45 }),
  },
};

const ASTONISHED: IShown = {
  ...pair({ browOuterUp: 0.85, eyeWide: 0.85 }),
  browInnerUp: 0.85,
};

/** A slow blink of heavy lids. */
const HEAVY: IExpression.IBlinks = {
  count: 1,
  gap: 0,
  close: 0.18,
  dwell: 0.35,
  open: 0.26,
};

/** The eyes go down and to the right, and a pressed smile follows. */
const EMBARRASSED: IExpression = {
  intensity: 0.7,
  times: [0.5, 1.8, 0.5],
  shows: {},
  turns: { "head.flexion": 10, ...eyesTurned({ down: 20, left: -15 }) },
  follow: {
    lag: 0.2,
    linger: 0.2,
    shows: {
      mouthSmileRight: 0.45,
      mouthSmileLeft: 0.4,
      ...pair({ mouthPress: 0.5 }),
    },
  },
  blinks: { count: 2, gap: 0.22, close: 0.075, dwell: 0.02, open: 0.155 },
};

const EXHAUSTED: IExpression = {
  intensity: 0.75,
  times: [0.8, 3, 0.8],
  shows: { ...pair({ eyeDroop: 0.6, mouthFrown: 0.2 }), jawOpen: 0.12 },
  blinks: HEAVY,
};

const BORED = {
  intensity: 0.7,
  times: [0.8, 3, 0.8],
  shows: { ...pair({ eyeDroop: 0.55, mouthFrown: 0.15 }), mouthShrugLower: 0.2 },
  blinks: { ...HEAVY, dwell: 0.25 },
} as const satisfies IExpression;

/** Faces by their names. All weights, degrees and seconds are chosen. */
export const EXPRESSIONS = {
  "joy-genuine": GENUINE,
  "joy-polite": { intensity: 0.75, times: [0.3, 1.5, 0.5], shows: { ...pair({ mouthSmile: 0.55, cheekSquint: 0.05 }), mouthClose: 0.4 } },
  "joy-grin": {
    intensity: 0.75, times: [0.3, 1.5, 0.7], shows: { ...pair({ mouthSmile: 0.9, mouthUpperUp: 0.25 }), jawOpen: 0.28 }, turns: { "head.flexion": -4, "chest.flexion": -2 },
    follow: { lag: 0.04, linger: 0.12, shows: pair({ cheekSquint: 0.8, eyeSquint: 0.55 }) },
  },
  "joy-warm": {
    intensity: 0.75, times: [0.4, 1.5, 0.8], shows: { ...pair({ mouthSmile: 0.4 }), mouthClose: 0.2 },
    follow: { lag: 0.06, linger: 0.12, shows: pair({ cheekSquint: 0.3, eyeSquint: 0.2 }) },
  },
  // Two faces without a name.
  show: { intensity: 1, times: [0.3, 0.8, 0.4], shows: pair({ browOuterUp: 0.5, mouthPress: 0.4 }), turns: { "head.flexion": -6 } },
  "show-sided": { ...smirk("Right", "Left", "eyeSquint"), intensity: 0.5 },
  "smirk-playful": { ...smirk("Left", "Right", "eyeWide") },
  "smirk-smug": { ...smirk("Right", "Left", "eyeSquint"), turns: { "head.flexion": -4 } },
  "smirk-wry": { ...smirk("Left", "Right", "eyeSquint") },
  "sadness-melancholy": {
    intensity: 0.7, times: [0.55, 2, 0.85], turns: { "head.flexion": 6, ...eyesTurned({ down: 13 }) },
    shows: { ...pair({ browInnerUp: 0.75, browDown: 0.25, mouthFrown: 0.65, mouthLowerDown: 0.15, eyeDroop: 0.3 }), chinDimple: 0.45 },
  },
  "sadness-dejected": {
    intensity: 0.7, times: [0.65, 2, 1], turns: { "head.flexion": 10, "chest.flexion": 3, ...shoulders({ up: -4, ahead: 5 }), ...eyesTurned({ down: 20 }) },
    shows: { ...pair({ browInnerUp: 0.6, mouthFrown: 0.65, eyeDroop: 0.55 }), mouthShrugLower: 0.45 }, blinks: { ...HEAVY, dwell: 0.3 },
  },
  "sadness-grief": {
    intensity: 0.85, times: [0.7, 2, 1], turns: { "head.flexion": 10, "chest.flexion": 4, ...shoulders({ ahead: 6 }), ...eyesTurned({ down: 20 }) },
    shows: { ...pair({ browInnerUp: 0.9, browDown: 0.25, mouthFrown: 0.65, mouthLowerDown: 0.3, eyeSquint: 0.4 }), chinDimple: 0.45, mouthShrugLower: 0.45, jawOpen: 0.1 },
    blinks: HEAVY,
  },
  "anger-simmering": {
    intensity: 0.8, times: [0.3, 1.5, 0.5], shows: pair({ browDown: 0.85, eyeSquint: 0.45, mouthPress: 0.65, neckTension: 0.4 }), turns: { "head.flexion": 5 },
  },
  "anger-fierce": {
    intensity: 0.8, times: [0.22, 1.5, 0.5], turns: { "head.flexion": 6 },
    shows: pair({ browDown: 0.85, eyeSquint: 0.45, eyeWide: 0.3, nostrilDilate: 0.55, mouthPress: 0.65, neckTension: 0.5 }),
  },
  "anger-snarl": {
    intensity: 0.8, times: [0.18, 1.5, 0.5], turns: { "neck.flexion": 4, "head.flexion": 4 },
    shows: { ...pair({ browDown: 0.85, eyeSquint: 0.45, nostrilDilate: 0.55, mouthUpperUp: 0.65, mouthLowerDown: 0.5, neckTension: 0.6 }), jawOpen: 0.25 },
  },
  // The chin sinks and the eyes stay on whom they are on.
  glare: {
    intensity: 0.75, times: [0.25, 2.5, 0.4], shows: pair({ browDown: 0.65, eyeSquint: 0.5, mouthPress: 0.35 }), turns: { "head.flexion": 10 },
  },
  "fear-uneasy": { intensity: 0.8, times: [0.2, 1.5, 0.6], shows: { ...pair({ eyeWide: 0.4, mouthStretch: 0.35 }), browInnerUp: 0.5 } },
  // The head is drawn back level on its neck.
  "fear-frightened": {
    intensity: 0.8, times: [0.15, 1.5, 0.6], turns: { "neck.flexion": -4, "head.flexion": 4, "chest.flexion": -3, ...shoulders({ up: 10 }) },
    shows: { ...pair({ browOuterUp: 0.55, browDown: 0.35, eyeWide: 0.85, eyeSquint: 0.25, mouthStretch: 0.75, neckTension: 0.5 }), browInnerUp: 0.85, jawOpen: 0.4 },
  },
  "fear-terror": {
    intensity: 0.8, times: [0.12, 1.5, 0.6], turns: { "neck.flexion": -6, "head.flexion": 6, "chest.flexion": -5, ...shoulders({ up: 16, ahead: 4 }) },
    shows: { ...pair({ browOuterUp: 0.7, browDown: 0.35, eyeWide: 1, eyeSquint: 0.25, mouthStretch: 0.9, neckTension: 0.7 }), browInnerUp: 1, jawOpen: 0.55 },
  },
  "surprise-mild": { intensity: 0.8, times: [0.15, 0.45, 0.35], shows: { ...pair({ browOuterUp: 0.55, eyeWide: 0.5 }), browInnerUp: 0.55, jawOpen: 0.25 } },
  "surprise-startled": {
    intensity: 0.8, times: [0.12, 0.45, 0.35], shows: { ...ASTONISHED, jawOpen: 0.5 }, turns: { "head.flexion": -4, "chest.flexion": -3, ...shoulders({ up: 8 }) },
  },
  "surprise-stunned": { intensity: 0.8, times: [0.1, 0.6, 0.35], shows: { ...ASTONISHED, jawOpen: 0.65 }, turns: { "head.flexion": -5, "chest.flexion": -3, ...shoulders({ up: 6 }) } },
  "disgust-distaste": { intensity: 0.75, times: [0.25, 1.2, 0.4], shows: pair({ noseSneer: 0.5, mouthUpperUp: 0.35 }) },
  // It turns away to the right.
  disgust: {
    intensity: 0.75, times: [0.2, 1.2, 0.4], turns: { "head.flexion": -3, "head.twist": -12 },
    shows: pair({ noseSneer: 0.85, mouthUpperUp: 0.65, nasolabialDeepen: 0.6, eyeSquint: 0.5, browDown: 0.4, mouthFrown: 0.35 }),
  },
  "disgust-revulsion": {
    intensity: 0.75, times: [0.18, 1.2, 0.4], turns: { "neck.flexion": -5, "head.flexion": 1 },
    shows: { ...pair({ noseSneer: 0.9, mouthUpperUp: 0.75, nasolabialDeepen: 0.7, eyeSquint: 0.6, browDown: 0.5, mouthFrown: 0.4 }), tongueOut: 0.2, jawOpen: 0.1 },
  },
  contempt: {
    intensity: 0.7, times: [0.25, 1.4, 0.4], shows: { mouthDimpleLeft: 0.7, mouthSmileLeft: 0.35, noseSneerLeft: 0.25, ...pair({ eyeDroop: 0.3 }) }, turns: { "head.flexion": -5 },
  },
  // The left brow is drawn down, and the head lies over to the right.
  confusion: {
    intensity: 0.7, times: [0.3, 1.5, 0.4], turns: { "head.abduction": 10 },
    shows: { browDownLeft: 0.55, browOuterUpRight: 0.25, browInnerUpRight: 0.4, ...pair({ eyeSquint: 0.35 }), jawOpen: 0.12, mouthPucker: 0.15 },
  },
  "concentration-calm": { intensity: 1, times: [0.3, 3, 0.4], shows: pair({ browDown: 0.4, eyeSquint: 0.3, mouthPress: 0.25 }) },
  "concentration-intense": { intensity: 1, times: [0.3, 3, 0.4], shows: pair({ browDown: 0.55, eyeSquint: 0.4, mouthPress: 0.35 }) },
  // The tongue is out at a corner of the mouth.
  "concentration-strained": {
    intensity: 1, times: [0.3, 3, 0.4], shows: { ...pair({ browDown: 0.55, eyeSquint: 0.45, mouthPress: 0.3 }), tongueOut: 0.1, tongueTipLeft: 0.3 },
  },
  // The left brow is up and the right one down, and the eyes go to the left.
  skepticism: {
    intensity: 0.75, times: [0.35, 1.6, 0.4], turns: { "neck.flexion": -3, "head.flexion": 6, ...eyesTurned({ left: 8 }) },
    shows: { browOuterUpLeft: 0.8, browInnerUpLeft: 0.35, mouthDimpleLeft: 0.3, browDownRight: 0.45, eyeSquintRight: 0.4, ...pair({ mouthPress: 0.35 }), chinDimple: 0.25 },
  },
  awe: {
    intensity: 0.7, times: [0.8, 2.5, 0.8], shows: { ...pair({ browOuterUp: 0.35, eyeWide: 0.45, mouthSmile: 0.15 }), browInnerUp: 0.45, jawOpen: 0.25 },
    turns: { "head.flexion": -8, "chest.flexion": -3 },
  },
  // It turns away from the pain, to the left.
  "pain-wince-sharp": {
    intensity: 0.85, times: [0.12, 0.6, 0.35], turns: { "head.flexion": 4, "head.abduction": -3, "head.twist": 10, "chest.flexion": -3, ...shoulders({ up: 12 }) },
    shows: {
      ...pair({ eyeBlink: 0.9, eyeSquint: 0.9, cheekSquint: 0.85, browDown: 0.8, noseSneer: 0.65, mouthUpperUp: 0.55, mouthStretch: 0.65, neckTension: 0.7 }), jawOpen: 0.3,
    },
  },
  "pain-wince-ache": {
    intensity: 0.85, times: [0.3, 2, 0.5], shows: { ...pair({ eyeBlink: 0.5, eyeSquint: 0.7, browDown: 0.5, mouthFrown: 0.45 }), browInnerUp: 0.5, jawOpen: 0.2 },
    turns: { "head.flexion": 5, "chest.flexion": 4 },
  },
  "pain-wince-grit": {
    intensity: 0.85, times: [0.15, 1.2, 0.4], shows: pair({ eyeSquint: 0.8, browDown: 0.8, mouthPress: 0.7, mouthStretch: 0.5, neckTension: 0.7 }),
    turns: { "head.flexion": 3, "chest.flexion": -3, ...shoulders({ up: 8 }) },
  },
  // The eyes go down and to the right, and the smile that follows is held back by the lips.
  embarrassment: { ...EMBARRASSED, turns: { ...EMBARRASSED.turns, "head.abduction": 3, "head.twist": -12, ...shoulders({ up: 6, ahead: 4 }) } },
  boredom: { ...BORED, turns: { "chest.flexion": 3, ...eyesTurned({ left: 9 }) } },
  squint: { intensity: 1, times: [0.25, 1, 0.3], shows: pair({ eyeSquint: 0.75, cheekSquint: 0.35, browDown: 0.4 }), turns: { "neck.flexion": 3, "head.flexion": -1 } },
  pout: { intensity: 1, times: [0.3, 1.2, 0.3], shows: { mouthPucker: 0.55, mouthShrugLower: 0.5, browInnerUp: 0.3 }, turns: { "head.flexion": 6 } },
  "tongue-out": { intensity: 1, times: [0.25, 0.8, 0.25], shows: { tongueOut: 0.7, jawOpen: 0.25, ...pair({ mouthSmile: 0.3, eyeSquint: 0.2 }) }, turns: { "head.flexion": 3 } },
  "wide-eyed": { intensity: 1, times: [0.1, 0.8, 0.3], shows: { ...pair({ eyeWide: 0.85, browOuterUp: 0.55 }), browInnerUp: 0.55 } },
  "nostril-flare": { intensity: 1, times: [0.15, 0.6, 0.3], shows: pair({ nostrilDilate: 0.85, mouthPress: 0.4, neckTension: 0.45 }), turns: { "chest.flexion": -4 } },
  exhaustion: { ...EXHAUSTED, turns: { "chest.flexion": 4, ...shoulders({ up: -5, ahead: 5 }) } },
} as const satisfies Record<string, IExpression>;

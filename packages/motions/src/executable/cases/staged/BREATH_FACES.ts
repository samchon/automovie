import { pair } from "../../../internal/expression/pair";
import type { playRows } from "./playRows";

/** Faces of a voice, a breath and a pain, at their fullest. All weights are chosen. */
export const BREATH_FACES = {
  chuckle: pair({ mouthSmile: 0.55, cheekSquint: 0.45, eyeSquint: 0.3 }),
  warm: { ...pair({ mouthSmile: 0.8, cheekSquint: 0.7, eyeSquint: 0.45 }), browInnerUp: 0.2 },
  belly: { ...pair({ mouthSmile: 0.9, cheekSquint: 0.9, eyeSquint: 0.9 }), browInnerUp: 0.35 },
  nervous: { ...pair({ mouthSmile: 0.5, eyeSquint: 0.6 }), browInnerUp: 0.45 },

  /** Scorn, on one side of the face. */
  scoff: { mouthSmileLeft: 0.4, noseSneerLeft: 0.35, mouthDimpleLeft: 0.4 },
  weep: { ...pair({ mouthFrown: 0.6, eyeSquint: 0.4 }), browInnerUp: 0.85, chinDimple: 0.5 },
  sob: { ...pair({ eyeSquint: 0.85, eyeBlink: 0.7, mouthFrown: 0.75, mouthStretch: 0.4 }), browInnerUp: 0.9, chinDimple: 0.55 },
  sniffle: pair({ noseSneer: 0.3, mouthUpperUp: 0.2, eyeSquint: 0.25 }),
  shout: { ...pair({ mouthUpperUp: 0.7, mouthLowerDown: 0.6, nostrilDilate: 0.6, browDown: 0.7, neckTension: 0.85 }), jawOpen: 0.75 },
  scream: { ...pair({ eyeWide: 0.85, mouthStretch: 0.6, neckTension: 0.85 }), browInnerUp: 0.85, jawOpen: 0.95 },
  sing: { jawOpen: 0.6, mouthFunnel: 0.3, browInnerUp: 0.3 },
  yawn: { ...pair({ eyeSquint: 0.8, eyeBlink: 0.6 }), jawOpen: 0.9, mouthFunnel: 0.4, browInnerUp: 0.3 },
  cough: { ...pair({ eyeSquint: 0.7, eyeBlink: 0.6, browDown: 0.4 }), jawOpen: 0.3 },

  /** Barely parted lips. */
  throat: { ...pair({ mouthPress: 0.2 }), jawOpen: 0.08 },
  choke: { ...pair({ eyeWide: 0.8, neckTension: 0.85 }), jawOpen: 0.4, browInnerUp: 0.7 },
  gaspShock: { ...pair({ eyeWide: 0.85, browOuterUp: 0.8 }), browInnerUp: 0.8, jawOpen: 0.55, mouthFunnel: 0.25 },
  gaspFear: { ...pair({ eyeWide: 0.85, browDown: 0.3, mouthStretch: 0.4 }), browInnerUp: 0.85, jawOpen: 0.45 },
  gaspDelight: { ...pair({ eyeWide: 0.7, browOuterUp: 0.6, mouthSmile: 0.4 }), browInnerUp: 0.8, jawOpen: 0.55 },
  retch: { ...pair({ mouthUpperUp: 0.5, browDown: 0.5, eyeSquint: 0.7 }), jawOpen: 0.4, tongueOut: 0.2 },
  pain: { ...pair({ browDown: 0.7, eyeSquint: 0.8, cheekSquint: 0.6, mouthStretch: 0.5 }), jawOpen: 0.2 },

  /** Shoulders drawn in against the cold. */
  freezing: { ...pair({ eyeSquint: 0.4, mouthStretch: 0.35, browDown: 0.25 }), browInnerUp: 0.35 },
} as const satisfies Record<string, playRows.IShown>;

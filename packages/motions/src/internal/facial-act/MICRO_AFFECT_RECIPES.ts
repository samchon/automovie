import type { IFacialSided } from "../facial-expression/IFacialSided";

/**
 * Minimal diagnostic muscle subsets of concealed affects for a micro-expression.
 *
 * Every weight is an authored choice: the upper face, a lip corner or the upper
 * lid carries only the trace of the affect. A leak is seldom even, so the
 * strongest weight of the leading side is about fifteen percent above the
 * other side's. Contempt shows on the leading side alone.
 */
export const MICRO_AFFECT_RECIPES: Readonly<
  Record<
    "anger" | "contempt" | "disgust" | "fear" | "joy" | "sadness" | "surprise" | "doubt",
    IFacialSided
  >
> = {
  anger: {
    leading: { browDown: 0.63, mouthPress: 0.4 },
    following: { browDown: 0.55, mouthPress: 0.35 },
    central: {},
  },
  contempt: {
    leading: { mouthDimple: 0.45, mouthUpperUp: 0.3 },
    following: {},
    central: {},
  },
  disgust: {
    leading: { noseSneer: 0.58, mouthUpperUp: 0.4 },
    following: { noseSneer: 0.5, mouthUpperUp: 0.35 },
    central: {},
  },
  fear: {
    leading: { browDown: 0.35, eyeWide: 0.52, mouthStretch: 0.52 },
    following: { browDown: 0.3, eyeWide: 0.45, mouthStretch: 0.45 },
    central: { browInnerUp: 0.45 },
  },
  joy: {
    leading: { mouthSmile: 0.35, cheekSquint: 0.46 },
    following: { mouthSmile: 0.3, cheekSquint: 0.4 },
    central: {},
  },
  sadness: {
    leading: { browInnerUp: 0.58, mouthFrown: 0.4 },
    following: { browInnerUp: 0.5, mouthFrown: 0.35 },
    central: {},
  },
  surprise: {
    leading: { browOuterUp: 0.58, eyeWide: 0.52 },
    following: { browOuterUp: 0.5, eyeWide: 0.45 },
    central: { browInnerUp: 0.3 },
  },
  doubt: {
    leading: { browInnerUp: 0.35 },
    following: { mouthPress: 0.3 },
    central: {},
  },
};

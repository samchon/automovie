import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/**
 * Minimal diagnostic muscle subsets of concealed affects for a micro-expression.
 *
 * Every channel weight and the side bias in `asymmetry` are authored choices:
 * the upper face, a lip corner or the upper lid carries only the trace of the
 * affect. The left side is fifteen percent stronger than the right, an authored
 * bias inside the ten to twenty-five percent of a suppressed leakage.
 */
export const MICRO_AFFECT_RECIPES: Readonly<
  Record<
    "anger" | "contempt" | "disgust" | "fear" | "joy" | "sadness" | "surprise" | "doubt",
    IAutoMovieExpressionRecipe
  >
> = {
  anger: {
    name: "microAnger",
    bases: [],
    channels: { browDownLeft: 0.55, browDownRight: 0.55, mouthPressLeft: 0.35, mouthPressRight: 0.35 },
    asymmetry: { left: 0.15, right: 0 },
  },
  contempt: {
    name: "microContempt",
    bases: [],
    channels: { mouthDimpleLeft: 0.45, mouthUpperUpLeft: 0.3 },
  },
  disgust: {
    name: "microDisgust",
    bases: [],
    channels: { noseSneerLeft: 0.5, noseSneerRight: 0.5, mouthUpperUpLeft: 0.35, mouthUpperUpRight: 0.35 },
    asymmetry: { left: 0.15, right: 0 },
  },
  fear: {
    name: "microFear",
    bases: [],
    channels: {
      browDownLeft: 0.3, browDownRight: 0.3, browInnerUp: 0.45,
      eyeWideLeft: 0.45, eyeWideRight: 0.45,
      mouthStretchLeft: 0.45, mouthStretchRight: 0.45,
    },
    asymmetry: { left: 0.15, right: 0 },
  },
  joy: {
    name: "microJoy",
    bases: [],
    channels: { mouthSmileLeft: 0.3, mouthSmileRight: 0.3, cheekSquintLeft: 0.4, cheekSquintRight: 0.4 },
    asymmetry: { left: 0.15, right: 0 },
  },
  sadness: {
    name: "microSadness",
    bases: [],
    channels: { browInnerUpLeft: 0.5, browInnerUpRight: 0.5, mouthFrownLeft: 0.35, mouthFrownRight: 0.35 },
    asymmetry: { left: 0.15, right: 0 },
  },
  surprise: {
    name: "microSurprise",
    bases: [],
    channels: { browInnerUp: 0.3, browOuterUpLeft: 0.5, browOuterUpRight: 0.5, eyeWideLeft: 0.45, eyeWideRight: 0.45 },
    asymmetry: { left: 0.15, right: 0 },
  },
  doubt: {
    name: "microDoubt",
    bases: [],
    channels: { browInnerUpRight: 0.35, mouthPressLeft: 0.3 },
  },
};

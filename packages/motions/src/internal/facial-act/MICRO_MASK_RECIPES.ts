import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/**
 * Masking beats that hide a micro-expression at a later beat.
 *
 * Every channel weight is an authored choice. A neutral mask is the absence of
 * a masking part and has no recipe.
 */
export const MICRO_MASK_RECIPES: Readonly<
  Record<"blink" | "lipPress" | "politeSmile", IAutoMovieExpressionRecipe>
> = {
  blink: {
    name: "microMaskBlink",
    bases: [],
    channels: { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
  },
  lipPress: {
    name: "microMaskLipPress",
    bases: [],
    channels: { mouthPressLeft: 0.6, mouthPressRight: 0.6 },
  },
  politeSmile: {
    name: "microMaskPoliteSmile",
    bases: [],
    channels: { mouthSmileLeft: 0.4, mouthSmileRight: 0.4 },
  },
};

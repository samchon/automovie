import type { AutoMovieExpressionPreset } from "@automovie/interface";

/** A preset facial expression at an intensity. */
export interface IPresetExpression {
  preset: AutoMovieExpressionPreset;
  intensity: number;
  blendshapes: null;
}

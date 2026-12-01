import type { AutoMovieExpressionPreset } from "@automovie/interface";

/** A preset facial expression at an intensity. */
export interface IMakeActorSynthesizerExpression {
  preset: AutoMovieExpressionPreset;
  intensity: number;
  blendshapes: null;
}

import type {
  AutoMovieExpressionPreset,
  IAutoMovieExpression,
} from "@automovie/interface";

/**
 * The rest expression of a preset: present but with zero intensity/channels.
 */
export function neutralExpression(
  preset: AutoMovieExpressionPreset,
): IAutoMovieExpression {
  return {
    preset,
    intensity: 0,
    blendshapes: null,
  };
}

import { AutoMovieGeometryExpressionChannelsOperations } from "@automovie/geometry";
import type { IAutoMovieExpression } from "@automovie/interface";

import { clampExpressionWeight } from "./clampExpressionWeight";
import { raiseExpressionWeight } from "./raiseExpressionWeight";

const EXPRESSION_PRESET_CHANNELS = AutoMovieGeometryExpressionChannelsOperations.EXPRESSION_PRESET_CHANNELS;

/**
 * Convert a semantic expression into direct channel weights.
 */
export function expressionChannelWeights(
  expression: IAutoMovieExpression | null,
): Map<string, number> {
  const weights: Map<string, number> = new Map<string, number>();
  if (expression === null) return weights;

  const intensity: number = clampExpressionWeight(expression.intensity);
  if (expression.preset !== "neutral") {
    raiseExpressionWeight(weights, expression.preset, intensity);
    for (const [channel, factor] of EXPRESSION_PRESET_CHANNELS[
      expression.preset
    ] ?? [])
      raiseExpressionWeight(weights, channel, intensity * factor);
  }
  for (const blendshape of expression.blendshapes ?? [])
    weights.set(blendshape.channel, clampExpressionWeight(blendshape.weight));
  return weights;
}

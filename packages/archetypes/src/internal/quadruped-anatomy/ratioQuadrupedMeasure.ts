import { AutoMovieCoreModelCompiler } from "@automovie/core";

/**
 * The law of one measure over another, `factor * value / whole`, which the model
 * compiler computes: a length over the height at the withers.
 */
export function ratioQuadrupedMeasure(
  value: number,
  whole: number,
  factor: number = 1,
): number {
  return AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor, powers: { value: 1, whole: -1 } }] },
    { value, whole },
  );
}

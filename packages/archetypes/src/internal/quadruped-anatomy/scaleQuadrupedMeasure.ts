import { AutoMovieCoreModelCompiler } from "@automovie/core";

/**
 * The law of one measure carried by a scale or a stated share, `value * scale`,
 * which the model compiler computes.
 */
export function scaleQuadrupedMeasure(value: number, scale: number): number {
  return AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { value: 1, scale: 1 } }] },
    { value, scale },
  );
}

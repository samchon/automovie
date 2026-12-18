import { AutoMovieCoreModelCompiler } from "@automovie/core";

/**
 * A fixed share of one drawn size, computed by the model compiler; `NaN` for a
 * size the draw lacks, which the compiler then reports.
 */
export function scaleDrawnSize(size: number, factor: number): number {
  if (!Number.isFinite(size)) return Number.NaN;
  return AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor, powers: { size: 1 } }] },
    { size },
  );
}

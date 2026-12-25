import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import { sampler } from "../engineLoftPoint/sampler";

/** Sample a section's world points at the given phases. */
export function ring(
  chain: IAutoMovieLoftChain,
  s: number,
  phases: readonly number[],
  phaseWeights?: Map<number, number[]>,
): IAutoMovieResult<AutoMovieVector3Tuple[], IAutoMovieGeometryError, null> {
  const point: ReturnType<typeof sampler> = sampler(chain, s, phaseWeights);
  if (!point.success) return point;
  const points: AutoMovieVector3Tuple[] = [];
  let warnings: IAutoMovieGeometryError[] | undefined;
  for (const phase of phases) {
    const sampled: ReturnType<typeof point.value> = point.value(phase);
    if (sampled.warnings !== undefined) {
      warnings ??= [...(point.warnings ?? [])];
      warnings.push(...sampled.warnings);
    }
    if (!sampled.success) {
      if (warnings !== undefined) return { ...sampled, warnings };
      return point.warnings === undefined
        ? sampled
        : { ...sampled, warnings: point.warnings };
    }
    points.push(sampled.value);
  }
  return warnings === undefined
    ? { ...point, value: points }
    : { success: true, value: points, warnings };
}

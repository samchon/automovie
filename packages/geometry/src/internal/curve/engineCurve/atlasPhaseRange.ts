import type {
  IAutoMovieBicubicAtlas64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import type { IAutoMovieBicubicAtlasRegistry64 } from "../../../geometry/surface/IAutoMovieBicubicAtlasRegistry64";
import { phase as canonicalPhase64 } from "../engineCanonicalBoundary64/phase";

/** Indices of the sorted samples in a closed binding, in canonical order. */
export function atlasPhaseRange(
  samples: readonly IAutoMovieCanonicalBoundaryPhase64[],
  binding: IAutoMovieBicubicAtlas64.IOccurrence["binding"],
  compare: IAutoMovieBicubicAtlasRegistry64.IResult["comparePhase"],
): [number, number] {
  const lower: number = Math.min(binding.start, binding.end);
  const upper: number = Math.max(binding.start, binding.end);
  function bound(value: number, after: boolean): number {
    let left: number = 0;
    let right: number = samples.length;
    let exact: IAutoMovieCanonicalBoundaryPhase64 | undefined;
    while (left < right) {
      const mid: number = Math.floor((left + right) / 2);
      const sample: IAutoMovieCanonicalBoundaryPhase64 = samples[mid]!;
      // Different dyadics can round to the same endpoint.
      const order: number = sample.value === value
        ? compare(sample, exact ??= canonicalPhase64(lower, upper, after ? 1 : 0))
        : sample.value - value;
      if (order < 0 || (after && order === 0)) left = mid + 1;
      else right = mid;
    }
    return left;
  }
  return [
    lower === 0 ? 0 : bound(lower, false),
    upper === 1 ? samples.length : bound(upper, true),
  ];
}

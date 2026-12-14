import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IBuiltSpaceSliceSegment,
} from "../built-space-slice/IBuiltSpaceSliceSegment";

/**
 * Where the line `from + t direction` crosses a plan segment, or null when it
 * does not or runs along it.
 */
export function crossing(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  segment: IBuiltSpaceSliceSegment,
): number | null {
  const ex: number = segment.to.x - segment.from.x;
  const ez: number = segment.to.z - segment.from.z;
  const denominator: number = direction.x * ez - direction.z * ex;
  if (denominator === 0) return null;
  const rx: number = segment.from.x - from.x;
  const rz: number = segment.from.z - from.z;
  const u: number = (rx * direction.z - rz * direction.x) / denominator;
  if (u < 0 || u > 1) return null;
  return (rx * ez - rz * ex) / denominator;
}

import type { IPlainRange } from "./IPlainRange";
import type { ITimingTrack } from "./ITimingTrack";
import { slopeRange } from "./slopeRange";

/** The size of a slope that does not change between two parameters, else `null`. */
export function constantSlope(
  track: ITimingTrack,
  from: number,
  to: number,
): number | null {
  const { least, greatest }: IPlainRange = slopeRange(track, from, to);
  const size: number = Math.max(Math.abs(least), Math.abs(greatest));
  return greatest - least <= SLOPE_ROUNDING * size ? size : null;
}

/**
 * Greatest change of a slope that counts as rounding, a share of it.
 *
 * It judges nothing. It tells where the formula of a straight way holds, and a greater change
 * within a short piece would be an acceleration that the formula does not see.
 */
const SLOPE_ROUNDING = 1e-9;

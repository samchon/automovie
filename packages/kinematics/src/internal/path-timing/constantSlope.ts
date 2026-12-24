import type { IPlainRange } from "./IPlainRange";
import type { ITimingTrack } from "./ITimingTrack";
import { slopeRange } from "./slopeRange";

/** Greatest change of a slope that counts as rounding, a share of it. */
const SLOPE_ROUNDING = 1e-9;

/** The size of a slope that does not change between two parameters, else `null`. */
export function constantSlope(track: ITimingTrack, from: number, to: number): number | null {
  const { least, greatest }: IPlainRange = slopeRange(track, from, to);
  const size: number = Math.max(Math.abs(least), Math.abs(greatest));
  return greatest - least <= SLOPE_ROUNDING * size ? size : null;
}

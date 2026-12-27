import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { evenSegments } from "./evenSegments";
import { segmentPieces } from "./segmentPieces";

/**
 * Write a ramp from the speed at the begin to one constant speed, and a ramp to the speed at
 * the end, as pieces of the way.
 *
 * @param ramp Seconds of each ramp, above 0 and at most half of the duration.
 */
export function evenPieces(
  stretch: ITimingStretch,
  ramp: number,
  duration: number,
): ITimingPieces {
  return segmentPieces(
    stretch.from,
    stretch.start,
    evenSegments(stretch, ramp, duration),
  );
}

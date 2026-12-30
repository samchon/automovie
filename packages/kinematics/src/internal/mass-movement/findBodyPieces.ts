import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";

/**
 * Find the curves that hold for a body over an interval, by its middle, because its ends
 * may be shared with the curves before and behind.
 */
export function findBodyPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieResolvedPieces | undefined {
  // Adjacent seconds have no representable midpoint. Use the inward
  // limit in that case, even if the preceding placement is listed first.
  const middle: number = start + (end - start) / 2;
  return pieces.find(
    (one) => one.body === body && (start < end && (middle === start || middle === end)
      ? holdsAt(one.interval, middle, middle === end ? "left" : "right")
      : one.interval.start <= middle && middle <= one.interval.end),
  );
}

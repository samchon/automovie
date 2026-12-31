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
  byBody?: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): IAutoMovieResolvedPieces | undefined {
  const own = byBody ? byBody.get(body) : pieces;
  if (!own) return undefined;
  // Adjacent seconds have no representable midpoint. Use the inward
  // limit in that case, even if the preceding placement is listed first.
  const middle: number = start + (end - start) / 2;
  const edge: boolean = start < end && (middle === start || middle === end);
  const edgeSide = middle === end ? "left" : "right";
  for (let i: number = 0; i < own.length; ++i) {
    const one: IAutoMovieResolvedPieces = own[i]!;
    if (one.body !== body) continue;
    if (
      edge
        ? holdsAt(one.interval, middle, edgeSide)
        : one.interval.start <= middle && middle <= one.interval.end
    )
      return one;
  }
  return undefined;
}

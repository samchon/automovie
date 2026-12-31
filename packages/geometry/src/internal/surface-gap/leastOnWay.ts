import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { dot } from "../vectors/tuple3/dot";
import { norm } from "../vectors/tuple3/norm";
import { scale } from "../vectors/tuple3/scale";
import { sub } from "../vectors/tuple3/sub";
import type { ISurfaceGapShares } from "./ISurfaceGapShares";

/**
 * The least length, up to rounding, of a vector that changes evenly from `begin` to `end` between two shares of that change.
 */
export function leastOnWay(
  begin: Readonly<AutoMovieVector3Tuple>,
  end: Readonly<AutoMovieVector3Tuple>,
  { from, to }: ISurfaceGapShares,
): number {
  const way: AutoMovieVector3Tuple = sub(end, begin);
  const length: number = norm(way);
  if (length === 0) return norm(begin);
  const nearest: number = -dot(begin, scale(way, 1 / length)) / length;
  const share: number = Math.min(to, Math.max(from, nearest));
  return norm([begin[0] + share * way[0], begin[1] + share * way[1], begin[2] + share * way[2]]);
}

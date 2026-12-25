import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

/**
 * Whether copied layer data are exactly equal.
 *
 * An absent source jet differs from a supplied one.
 */
export function sameFrame(
  frame: IAutoMovieLoftSectionFrame | undefined,
  snapshot: IAutoMovieLoftSectionFrame,
): boolean {
  function same(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): boolean {
    return a.length === 3 && b.length === 3 &&
      a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  }
  return frame !== undefined && same(frame.origin, snapshot.origin) &&
    same(frame.u, snapshot.u) && same(frame.v, snapshot.v);
}

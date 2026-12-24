import {
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { IGaitKnot } from "./IGaitKnot";

/**
 * Prepare the reading of a moving reference at a second.
 *
 * It rests at its first knot before that knot's second and at its last after.
 */
export function readKnot(
  knots: readonly IGaitKnot[],
): (
  second: number,
) => IGaitKnot {
  const seconds: Float64Array = Float64Array.from(
    knots,
    (knot: IGaitKnot): number => knot.second,
  );
  return (second: number): IGaitKnot => {
    if (second <= seconds[0]!) return { ...knots[0]!, second };
    if (second >= seconds.at(-1)!) return { ...knots.at(-1)!, second };
    const k: number = Sorted.locateSpan(seconds, second);
    const from: IGaitKnot = knots[k]!, to: IGaitKnot = knots[k + 1]!;
    const share: number = (second - from.second) / (to.second - from.second);
    return {
      second,
      position: V.addScaled(
        from.position,
        V.subtract(to.position, from.position),
        share,
      ),
      heading: from.heading + (to.heading - from.heading) * share,
    };
  };
}

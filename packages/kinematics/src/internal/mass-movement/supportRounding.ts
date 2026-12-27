import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";

/**
 * Rounding of a load line in metres, in the frame of the first corner.
 *
 * The centre and the moment arms both enter the projection. Use the longest
 * path from the origin to the centre through a corner, even on a point support.
 * The factor covers the products and sums in turning and projecting the wrench.
 */
export function supportRounding(
  centre: Vector,
  contacts: IBearingQuestion["contacts"],
  reaches?: readonly number[],
): number {
  let furthest: number = V.length(centre);
  let index: number = 0;
  for (const { corners } of contacts)
    for (const corner of corners) {
      const reach: number = reaches?.[index++] ?? V.length(corner);
      furthest = Math.max(furthest, reach + V.distance(corner, centre));
    }
  return 64 * Number.EPSILON * furthest;
}

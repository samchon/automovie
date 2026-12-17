import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { closestPointsBetweenSegments } from "../segment-geometry/segmentDistanceOperations/closestPointsBetweenSegments";
import type { IndexedClothStencil } from "./IndexedClothStencil";
import { indexedClothSegmentFraction } from "./indexedClothSegmentFraction";

/** Edge-edge contact weights from the closest points of two segments. */
export function indexedClothEdgeWeights(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
): IndexedClothStencil {
  const pair: ReturnType<typeof closestPointsBetweenSegments> =
    closestPointsBetweenSegments(a, b, c, d);
  const s: number = indexedClothSegmentFraction(a, b, pair.pointA);
  const t: number = indexedClothSegmentFraction(c, d, pair.pointB);
  return [1 - s, s, t - 1, -t];
}

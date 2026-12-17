import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IClosestSegmentParameters } from "../segment-geometry/IClosestSegmentParameters";
import { prepareClosestSegment } from "../segment-geometry/prepareClosestSegment";
import { solveClosestSegmentParameters } from "../segment-geometry/solveClosestSegmentParameters";
import type { IndexedClothStencil } from "./IndexedClothStencil";

/** Edge-edge contact weights from the closest points of two segments. */
export function indexedClothEdgeWeights(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
): IndexedClothStencil {
  const shares: IClosestSegmentParameters | null = solveClosestSegmentParameters(
    prepareClosestSegment(a, b),
    prepareClosestSegment(c, d),
  );
  // Edges drawn together into one point touch at their starts.
  if (shares === null) return [1, 0, -1, 0];
  return [1 - shares.s, shares.s, shares.t - 1, 0 - shares.t];
}

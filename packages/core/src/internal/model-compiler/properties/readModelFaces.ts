import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import type { IModelRelated } from "./IModelRelated";
import { cornerModelSolid } from "./cornerModelSolid";

/**
 * Each solid's corners on a site's plane as a convex outline, in the site's
 * frame, as `SupportMap::local_support_feature` of Parry `b3c3584ce9`
 * (`src/shape/polygonal_feature_map.rs`) reads a face from its vertices.
 *
 * @returns One outline for each solid that touches the plane; one of two points
 *   or fewer touches it with an edge or a corner.
 */
export function readModelFaces(
  solids: IModelRelated["solids"],
): IAutoMovieVector3[][] {
  const hull: ReturnType<typeof prepareConvexHull2D> = prepareConvexHull2D();
  const faces: IAutoMovieVector3[][] = [];
  for (const [solid, frame] of solids) {
    const flat: IAutoMovieVector3[] = cornerModelSolid(solid)
      .map(preparePoint(frame))
      .filter(
        ({ y }: IAutoMovieVector3): boolean =>
          Math.abs(y) <= TRANSFORM_TOLERANCE,
      )
      .map(({ x, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x, y: 0, z }));
    if (flat.length !== 0) faces.push(hull(flat));
  }
  return faces;
}

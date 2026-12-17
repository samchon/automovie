import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { boxPrimitiveCorners } from "../../primitive-tessellation/boxPrimitiveCorners";
import { radialPrimitiveCorners } from "../../primitive-tessellation/radialPrimitiveCorners";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import type { IModelSolid } from "../IModelSolid";
import type { IModelRelated } from "./relateModelPart";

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

/** A solid's corners in its own frame; a ball or a capsule has none. */
export function cornerModelSolid(
  solid: IModelSolid,
): readonly IAutoMovieVector3[] {
  if (solid.cell !== null) return solid.cell.points;
  const shape: IAutoMoviePrimitiveShape = (
    solid.geometry as { shape: IAutoMoviePrimitiveShape }
  ).shape;
  if (shape.type === "box") return boxPrimitiveCorners(shape);
  return shape.type === "cylinder" || shape.type === "cone"
    ? radialPrimitiveCorners(shape)
    : [];
}

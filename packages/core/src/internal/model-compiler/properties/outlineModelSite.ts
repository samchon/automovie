import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { boxPrimitiveCorners } from "../../primitive-tessellation/boxPrimitiveCorners";
import { radialPrimitiveCorners } from "../../primitive-tessellation/radialPrimitiveCorners";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import type { IModelSolid } from "../IModelSolid";
import type { IModelPartReading } from "../readModelPart";

/**
 * The convex outline of the part's corners that lie on a site's plane, in the
 * site's frame, as `SupportMap::local_support_feature` of Parry `b3c3584ce9`
 * (`src/shape/polygonal_feature_map.rs`) reads a face from its vertices.
 *
 * @param part The part the site stands on, as {@link readModelPart} reads it.
 * @param site The site's frame in the same space as the part's owner.
 * @throws {Error} If the plane holds no face of the part.
 */
export function outlineModelSite(
  part: IModelPartReading,
  site: IAutoMovieRigidTransform,
): IAutoMovieVector3[] {
  const read: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocalPoint(site);
  const compose: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(part.frame);
  const flat: IAutoMovieVector3[] = [];
  for (const [solid, frame] of part.solids) {
    const place: IAutoMovieRigidTransform = compose(frame);
    const compound: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
      prepareCompose(place);
    for (const corner of corners(solid)) {
      const point: IAutoMovieVector3 = read(
        compound({ position: corner, rotation: IDENTITY }).position,
      );
      if (Math.abs(point.y) <= TRANSFORM_TOLERANCE)
        flat.push({ x: point.x, y: 0, z: point.z });
    }
  }
  const outline: IAutoMovieVector3[] = prepareConvexHull2D()(flat);
  if (outline.length < 3)
    throw new Error(
      "no flat face of its part lies on the site, so state its extent",
    );
  return outline;
}

const IDENTITY: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };

/** A solid's corners; a ball or a capsule has none. */
function corners(solid: IModelSolid): readonly IAutoMovieVector3[] {
  if (solid.cell !== null) return solid.cell.points;
  const shape: IAutoMoviePrimitiveShape = (
    solid.geometry as { shape: IAutoMoviePrimitiveShape }
  ).shape;
  if (shape.type === "box") return boxPrimitiveCorners(shape);
  return shape.type === "cylinder" || shape.type === "cone"
    ? radialPrimitiveCorners(shape)
    : [];
}

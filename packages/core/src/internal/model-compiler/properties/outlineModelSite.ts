import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { PRIMITIVE_RADIAL_SEGMENTS } from "../../primitive-tessellation/PRIMITIVE_RADIAL_SEGMENTS";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { prepareLocalPoint } from "../../rigid-transforms/rigidTransform/prepareLocalPoint";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import { boxCorners } from "../../vectors/vector3/boxCorners";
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

/** A solid's corners; a round end gives the corners Core draws it with. */
function corners(solid: IModelSolid): readonly IAutoMovieVector3[] {
  if (solid.cell !== null) return solid.cell.points;
  const shape: IAutoMoviePrimitiveShape = (
    solid.geometry as { shape: IAutoMoviePrimitiveShape }
  ).shape;
  if (shape.type === "box") {
    const half: IAutoMovieVector3 = {
      x: shape.width / 2,
      y: shape.height / 2,
      z: shape.depth / 2,
    };
    return boxCorners({ x: -half.x, y: -half.y, z: -half.z }, half);
  }
  if (shape.type !== "cylinder" && shape.type !== "cone") return [];
  return (shape.type === "cone" ? [0.5] : [-0.5, 0.5]).flatMap(
    (end: number): IAutoMovieVector3[] =>
      Array.from(
        { length: PRIMITIVE_RADIAL_SEGMENTS },
        (_: unknown, k: number): IAutoMovieVector3 => {
          const angle: number = (2 * Math.PI * k) / PRIMITIVE_RADIAL_SEGMENTS;
          return {
            x: shape.radius * Math.cos(angle),
            y: end * shape.height,
            z: shape.radius * Math.sin(angle),
          };
        },
      ),
  );
}

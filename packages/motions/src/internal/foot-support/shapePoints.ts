import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { circlePoints } from "./circlePoints";

/**
 * Points on a collider placed by its segment's neutral pose, world metres: a
 * hull's vertices, a box's corners, and the horizontal circles of a sphere or a
 * capsule's two end spheres.
 */
export function shapePoints(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] {
  const solid: AutoMovieEnginePhysicsGjkTypes.ISolid =
    AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(pose);
  if (shape.kind === "box" || shape.kind === "hull") return solid.points;

  const first: IAutoMovieVector3 = solid.points[0]!;
  return shape.kind === "sphere"
    ? circlePoints(first, solid.radius)
    : [
        ...circlePoints(solid.points[1]!, solid.radius),
        ...circlePoints(first, solid.radius),
      ];
}

import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type {
  IPhysicalShapeFrame,
} from "../physical-shape/frame/IPhysicalShapeFrame";
import { rotateVector } from "../rotation/quaternion";
import { closestPointsBetweenSegments } from "../segment-geometry/segmentDistanceOperations";
import {
  addScaled,
  cross,
  dot,
  length,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IRoundContact } from "./IRoundContact";

/**
 * The closed-form contact of two round shapes.
 *
 * Where the cores meet, no direction is nearest: crossing axes take their common
 * perpendicular, turned from the first centre toward the second, and otherwise the
 * first capsule's local X axis, or the first sphere's, which is perpendicular to
 * every capsule axis it lies along.
 */
export function readRoundPair(
  shapeA: IRoundContact,
  shapeB: IRoundContact,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
): IAutoMoviePhysicalShapePairContact {
  const turned: boolean = shapeA.kind === "sphere" && shapeB.kind === "capsule";
  const a: IPhysicalShapeFrame = shapeA.frame(poseA);
  const b: IPhysicalShapeFrame = shapeB.frame(poseB);
  const [a0, a1]: [IAutoMovieVector3, IAutoMovieVector3] = shapeA.axis(a);
  const [b0, b1]: [IAutoMovieVector3, IAutoMovieVector3] = shapeB.axis(b);
  const closest: IAutoMovieClosestSegmentPoints =
    closestPointsBetweenSegments(a0, a1, b0, b1);
  let normal: IAutoMovieVector3;
  // Axes that meet within the rounding of their ends give no direction.
  const reach: number = Math.max(
    length(a0),
    length(a1),
    length(b0),
    length(b1),
  );
  if (closest.distance > weldDistance(reach))
    normal = scale(
      subtract(closest.pointB, closest.pointA),
      1 / closest.distance,
    );
  else {
    const spanA: IAutoMovieVector3 = subtract(a1, a0);
    const spanB: IAutoMovieVector3 = subtract(b1, b0);
    const common: IAutoMovieVector3 = cross(spanA, spanB);
    const sine: number = length(common);
    if (
      sine > weldDistance(length(spanA) * length(spanB))
    ) {
      const toward: number = dot(common, subtract(b.centre, a.centre));
      normal = scale(
        common,
        (toward < 0 ? -1 : 1) / sine,
      );
    } else
      normal = rotateVector(
        turned ? b.rotation : a.rotation,
        { x: 1, y: 0, z: 0 },
      );
  }
  return {
    distance: closest.distance - shapeA.radius - shapeB.radius,
    normal,
    pointA: addScaled(closest.pointA, normal, shapeA.radius),
    pointB: addScaled(closest.pointB, normal, -shapeB.radius),
  };
}

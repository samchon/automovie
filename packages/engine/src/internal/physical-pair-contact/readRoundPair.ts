import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IPhysicalShapeFrame,
} from "../physical-shape/frame/IPhysicalShapeFrame";
import type { IRoundContact } from "./IRoundContact";
import { addScaled } from "../vectors/vector3";
import { closestPointsBetweenSegments } from "../segment-geometry/segmentDistanceOperations";
import { cross } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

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
  if (closest.distance > 1e-12)
    normal = scale(
      subtract(closest.pointB, closest.pointA),
      1 / closest.distance,
    );
  else {
    const spanA: IAutoMovieVector3 = subtract(a1, a0);
    const spanB: IAutoMovieVector3 = subtract(b1, b0);
    const common: IAutoMovieVector3 = cross(
      spanA,
      spanB,
    );
    const sine: number = length(common);
    if (
      sine >
      1e-12 *
        length(spanA) *
        length(spanB)
    ) {
      const toward: number = dot(
        common,
        subtract(b.centre, a.centre),
      );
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
    pointA: addScaled(
      closest.pointA,
      normal,
      shapeA.radius,
    ),
    pointB: addScaled(
      closest.pointB,
      normal,
      -shapeB.radius,
    ),
  };
}

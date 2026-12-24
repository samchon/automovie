import { AutoMovieGeometryQuaternion as Quaternion, AutoMovieGeometryVector3 as Vector3 } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** How far two places are from each other: the greatest way of their origins and of two turned points. */
export function measureApart(one: IAutoMovieRigidTransform, two: IAutoMovieRigidTransform): number {
  return Math.max(
    Vector3.distance(one.position, two.position),
    ...[{ x: 1, y: 2, z: 3 }, { x: -3, y: 1, z: 1 }].map((point): number =>
      Vector3.distance(Quaternion.rotateVector(one.rotation, point), Quaternion.rotateVector(two.rotation, point))),
  );
}

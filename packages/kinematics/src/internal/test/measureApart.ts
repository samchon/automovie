import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** How far two places are from each other: the greatest way of their origins and of two turned points. */
export function measureApart(one: IAutoMovieRigidTransform, two: IAutoMovieRigidTransform): number {
  return Math.max(
    AutoMovieGeometryVector3.distance(one.position, two.position),
    ...[{ x: 1, y: 2, z: 3 }, { x: -3, y: 1, z: 1 }].map((point): number =>
      AutoMovieGeometryVector3.distance(AutoMovieGeometryQuaternion.rotateVector(one.rotation, point), AutoMovieGeometryQuaternion.rotateVector(two.rotation, point))),
  );
}

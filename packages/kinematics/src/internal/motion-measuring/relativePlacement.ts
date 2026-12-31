import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Use the same axes for an observed pose and its motion, without recovering a rotation vector. */
export function relativePlacement(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform) {
  const { x, y, z, w } = a.rotation;
  const back: IAutoMovieQuaternion = { x: -x, y: -y, z: -z, w };
  const apart = AutoMovieGeometryVector3.subtract(b.position, a.position);
  const directions = AXES.map((axis) =>
    AutoMovieGeometryQuaternion.rotateVector(b.rotation, axis),
  );
  const list = (vectors: readonly IAutoMovieVector3[]): Float64Array => Float64Array.from(
    vectors.flatMap((vector) => {
      const point = AutoMovieGeometryQuaternion.rotateVector(back, vector);
      return [point.x, point.y, point.z];
    }),
  );
  return { place: list([apart]), axes: list(directions), apart, directions, list };
}

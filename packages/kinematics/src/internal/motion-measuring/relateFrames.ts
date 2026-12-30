import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { ITrackEnd } from "./ITrackEnd";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * See one placed frame from another, with its rates.
 *
 * With `p`, `v` and `w` of both in the world and `R` the attitude of the first, the place
 * is `R^T (pb - pa)` and its rate `R^T (vb - va - wa x (pb - pa))`. An axis `d` of the
 * second has the rate `R^T ((wb - wa) x d)`.
 */
export function relateFrames(
  a: AutoMovieKinematicsFrameReading.IPlaced,
  b: AutoMovieKinematicsFrameReading.IPlaced,
): ITrackEnd {
  const { cross, scale, subtract } = AutoMovieGeometryVector3;
  const { place, axes, apart, directions, list } = relativePlacement(a.at, b.at);
  const [va, vb] = [a.velocity?.linear ?? NONE, b.velocity?.linear ?? NONE];
  const [wa, wb] = [a.velocity?.angular ?? NONE, b.velocity?.angular ?? NONE].map(
    (turn) => scale(turn, AutoMovieGeometryQuaternion.DEG2RAD),
  );
  const spin: IAutoMovieVector3 = subtract(wb!, wa!);
  return {
    place,
    axes,
    placeRate: list([subtract(subtract(vb, va), cross(wa!, apart))]),
    axesRate: list(directions.map((axis) => cross(spin, axis))),
  };
}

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

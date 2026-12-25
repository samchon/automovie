import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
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
  const { x, y, z, w } = a.at.rotation;
  const back: IAutoMovieQuaternion = { x: -x, y: -y, z: -z, w };
  const seen = (v: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(
    back,
    v,
  );
  const [va, vb] = [a.velocity?.linear ?? NONE, b.velocity?.linear ?? NONE];
  const [wa, wb] = [a.velocity?.angular ?? NONE, b.velocity?.angular ?? NONE].map(
    (turn) => scale(turn, AutoMovieGeometryQuaternion.DEG2RAD),
  );
  const apart: IAutoMovieVector3 = subtract(b.at.position, a.at.position);
  const spin: IAutoMovieVector3 = subtract(wb!, wa!);
  const axes: readonly IAutoMovieVector3[] = AXES.map((axis) =>
    AutoMovieGeometryQuaternion.rotateVector(b.at.rotation, axis),
  );
  const list = (vectors: readonly IAutoMovieVector3[]): Float64Array => Float64Array.from(
    vectors.map(seen).flatMap((v) => [v.x, v.y, v.z]),
  );
  return {
    place: list([apart]),
    placeRate: list([subtract(subtract(vb, va), cross(wa!, apart))]),
    axes: list(axes),
    axesRate: list(axes.map((axis) => cross(spin, axis))),
  };
}

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISpin } from "./ISpin";

/**
 * The turn of four numbers that are brought to unit length, with their rates.
 *
 * With `Q` as stored and `n` its squared length, the turning speed is `2 vec(Q' Q*) / n`:
 * what changes the length alone adds to the real part only. Its rate is
 * `2 vec(Q'' Q*) / n` less the turning speed times `2 Q.Q' / n`.
 */
export function spinCurve(
  [values, rates, accelerations]: readonly [Float64Array, Float64Array, Float64Array],
): ISpin {
  const { dot, multiply, normalize } = AutoMovieGeometryQuaternion;
  const read = (list: Float64Array): IAutoMovieQuaternion => ({
    x: list[0]!,
    y: list[1]!,
    z: list[2]!,
    w: list[3]!,
  });
  const q: IAutoMovieQuaternion = read(values);
  const back: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
  const square: number = dot(q, q);
  const turn = (rate: Float64Array): IAutoMovieVector3 => {
    const { x, y, z } = multiply(read(rate), back);
    return AutoMovieGeometryVector3.scale({ x, y, z }, 2 / square);
  };
  const turning: IAutoMovieVector3 = turn(rates);
  return {
    rotation: normalize(q),
    turning,
    turningRate: AutoMovieGeometryVector3.addScaled(
      turn(accelerations),
      turning,
      (-2 * dot(q, read(rates))) / square,
    ),
  };
}

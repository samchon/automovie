import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISpin } from "./ISpin";

/**
 * The turn by a rotation vector `s` that changes with the rates `u` and `u'`.
 *
 * Its turning speed is `J u` with the left Jacobian `J = 1 + A [s] + B [s]^2`, where
 * `A = (1 - cos) / t^2` and `B = (t - sin) / t^3` at the length `t` of `s`. The rate of it
 * is `J u'` with `(s.u) (A'/t s x u + B'/t s x (s x u)) + B u x (s x u)`.
 */
export function spinVector(
  s: IAutoMovieVector3,
  u: IAutoMovieVector3,
  uRate: IAutoMovieVector3,
): ISpin {
  const { add, addScaled, cross, dot, length, scale } = AutoMovieGeometryVector3;
  const t: number = length(s);
  const q: number = t * t;
  const [cos, sin]: readonly [number, number] = [
    AutoMovieGeometryMath.cos(t),
    AutoMovieGeometryMath.sin(t),
  ];
  const small: boolean = t < SMALL;
  const a: number = small
    ? 1 / 2 - q * (1 / 24 - q * (1 / 720 - q / 40320))
    : (1 - cos) / q;
  const b: number = small
    ? 1 / 6 - q * (1 / 120 - q * (1 / 5040 - q / 362880))
    : (t - sin) / (q * t);
  const aRate: number = small
    ? -1 / 12 + q * (1 / 180 - q * (1 / 6720 - q / 453600))
    : (t * sin - 2 * (1 - cos)) / (q * q);
  const bRate: number = small
    ? -1 / 60 + q * (1 / 1260 - q * (1 / 60480 - q / 4989600))
    : (t * (1 - cos) - 3 * (t - sin)) / (q * q * t);
  const jacobian = (v: IAutoMovieVector3): IAutoMovieVector3 => {
    const across: IAutoMovieVector3 = cross(s, v);
    return addScaled(addScaled(v, across, a), cross(s, across), b);
  };
  const across: IAutoMovieVector3 = cross(s, u);
  const along: number = dot(s, u);
  const rotation: Float64Array = new Float64Array(4);
  AutoMovieGeometryRotationVectorOperations.turnOfVector(
    s.x,
    s.y,
    s.z,
    rotation,
    0,
  );
  return {
    rotation: {
      x: rotation[0]!,
      y: rotation[1]!,
      z: rotation[2]!,
      w: rotation[3]!,
    },
    turning: jacobian(u),
    turningRate: add(
      jacobian(uRate),
      add(
        scale(addScaled(scale(across, aRate), cross(s, across), bRate), along),
        scale(cross(u, across), b),
      ),
    ),
  };
}

/** Below this turn, radians, the four factors are read off their series, which loses less than their quotients. */
const SMALL: number = 0.1;

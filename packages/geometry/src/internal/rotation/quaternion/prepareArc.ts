import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  asinBinary64,
  hypotBinary64,
  sinBinary64,
} from "../../binary64/binary64Operations";

/**
 * Prepare the shorter arc between two unit rotations, at one angular speed.
 *
 * `prepareSlerp` takes the normalized chord between near endpoints, whose
 * speed changes along the way. This stays on the arc however near they are:
 * the chord of an angle is 2 sin(angle / 2), which keeps small angles whose
 * dot product rounds to one.
 */
export function prepareArc(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): (ratio: number) => IAutoMovieQuaternion {
  const sign: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0
    ? -1
    : 1;
  const x: number = b.x * sign;
  const y: number = b.y * sign;
  const z: number = b.z * sign;
  const w: number = b.w * sign;
  const angle: number =
    2 * asinBinary64(hypotBinary64(a.x - x, a.y - y, a.z - z, a.w - w) / 2);
  if (angle === 0) return (): IAutoMovieQuaternion => a;
  const denominator: number = sinBinary64(angle);
  return (ratio: number): IAutoMovieQuaternion => {
    const left: number = sinBinary64((1 - ratio) * angle) / denominator;
    const right: number = sinBinary64(ratio * angle) / denominator;
    return {
      x: left * a.x + right * x,
      y: left * a.y + right * y,
      z: left * a.z + right * z,
      w: left * a.w + right * w,
    };
  };
}

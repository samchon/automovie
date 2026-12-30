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
  const ax: number = a.x;
  const ay: number = a.y;
  const az: number = a.z;
  const aw: number = a.w;
  const bx: number = b.x;
  const by: number = b.y;
  const bz: number = b.z;
  const bw: number = b.w;
  const sign: number = ax * bx + ay * by + az * bz + aw * bw < 0 ? -1 : 1;
  const x: number = bx * sign;
  const y: number = by * sign;
  const z: number = bz * sign;
  const w: number = bw * sign;
  const halfChord: number = Math.min(
    1,
    hypotBinary64(ax - x, ay - y, az - z, aw - w) / 2,
  );
  const angle: number = 2 * asinBinary64(halfChord);
  if (angle === 0)
    return (): IAutoMovieQuaternion => ({ x: ax, y: ay, z: az, w: aw });
  const denominator: number = sinBinary64(angle);
  if (denominator === 0)
    return (): IAutoMovieQuaternion => ({ x: ax, y: ay, z: az, w: aw });
  return (ratio: number): IAutoMovieQuaternion => {
    const left: number = sinBinary64((1 - ratio) * angle) / denominator;
    const right: number = sinBinary64(ratio * angle) / denominator;
    return {
      x: left * ax + right * x,
      y: left * ay + right * y,
      z: left * az + right * z,
      w: left * aw + right * w,
    };
  };
}

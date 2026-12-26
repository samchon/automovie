import type { IAutoMovieRigJointBall } from "@automovie/interface";

import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ISwungAxis } from "./ISwungAxis";

/** Radians below which a quotient is taken from its series, whose next term is below 3e-15 here. */
const SMALL: number = 0.1;

/**
 * Turn the twist axis of a ball by a swing.
 *
 * With `s` the length of the swing's rotation vector, `x` along `side` and `y` along
 * `across`, which is `axis` cross `side`, the axis turns to
 * `axis cos s + (y side - x across) sin s / s`.
 *
 * @param x Swing about `side`, degrees.
 * @param y Swing about `axis` cross `side`, degrees.
 */
export function swingAxis(
  { axis, side }: Pick<IAutoMovieRigJointBall, "axis" | "side">,
  x: number,
  y: number,
): ISwungAxis {
  const a: number = x * DEG2RAD;
  const b: number = y * DEG2RAD;
  const size: number = hypotBinary64(a, b);
  const square: number = size * size;
  const cosine: number = cosBinary64(size);
  const sine: number = size === 0 ? 1 : sinBinary64(size) / size;
  /** `(cos s - sin s / s) / s²`, whose two terms are nearly equal for a small swing. */
  const bend: number = size < SMALL
    ? -1 / 3 + square * (1 / 30 + square * (-1 / 840 + square / 45360))
    : (cosine - sine) / size / size;
  const ax: number = axis.x;
  const ay: number = axis.y;
  const az: number = axis.z;
  const sx: number = side.x;
  const sy: number = side.y;
  const sz: number = side.z;
  const cx: number = ay * sz - az * sy;
  const cy: number = az * sx - ax * sz;
  const cz: number = ax * sy - ay * sx;
  /** Direction square to the axis in which the swing leads, as long as the swing. */
  const wx: number = sx * b + cx * -a;
  const wy: number = sy * b + cy * -a;
  const wz: number = sz * b + cz * -a;
  const aNegSine: number = -a * sine;
  const aBend: number = a * bend;
  const bNegSine: number = -b * sine;
  const bBend: number = b * bend;
  return {
    direction: {
      x: ax * cosine + wx * sine,
      y: ay * cosine + wy * sine,
      z: az * cosine + wz * sine,
    },
    byX: {
      x: ax * aNegSine + -cx * sine + wx * aBend,
      y: ay * aNegSine + -cy * sine + wy * aBend,
      z: az * aNegSine + -cz * sine + wz * aBend,
    },
    byY: {
      x: ax * bNegSine + sx * sine + wx * bBend,
      y: ay * bNegSine + sy * sine + wy * bBend,
      z: az * bNegSine + sz * sine + wz * bBend,
    },
  };
}

import type {
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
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
  const [a, b]: readonly [number, number] = [x * DEG2RAD, y * DEG2RAD];
  const size: number = hypotBinary64(a, b);
  const square: number = size * size;
  const cosine: number = cosBinary64(size);
  const sine: number = size === 0 ? 1 : sinBinary64(size) / size;
  /** `(cos s - sin s / s) / s²`, whose two terms are nearly equal for a small swing. */
  const bend: number = size < SMALL
    ? -1 / 3 + square * (1 / 30 + square * (-1 / 840 + square / 45360))
    : (cosine - sine) / size / size;
  const across: IAutoMovieVector3 = V.cross(axis, side);
  /** Direction square to the axis in which the swing leads, as long as the swing. */
  const way: IAutoMovieVector3 = V.addScaled(V.scale(side, b), across, -a);
  const change = (value: number, own: IAutoMovieVector3): IAutoMovieVector3 =>
    V.addScaled(
      V.addScaled(V.scale(axis, -value * sine), own, sine),
      way,
      value * bend,
    );
  return {
    direction: V.addScaled(V.scale(axis, cosine), way, sine),
    byX: change(a, V.scale(across, -1)),
    byY: change(b, side),
  };
}

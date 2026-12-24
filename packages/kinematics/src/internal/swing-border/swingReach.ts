import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigJointBall, IAutoMovieVector3 } from "@automovie/interface";

import type { ISwingReach } from "./ISwingReach";

/** A whole turn, degrees. */
const TURN: number = 360;

/**
 * Where a swing of a ball lies in its measured border.
 *
 * With `s` the length of the swing's rotation vector, `x` along `side` and `y` along
 * `across`, the twist axis turns to `axis cos s + (y side - x across) sin s / s`.
 *
 * @param x Swing about `side`, degrees.
 * @param y Swing about `axis` cross `side`, degrees.
 */
export function swingReach({ axis, side }: IAutoMovieRigJointBall, { pole, from, rows }: IAutoMovieRigJointBall.IBorder, x: number, y: number): ISwingReach {
  const size: number = AutoMovieGeometryMath.hypot(x, y);
  const angle: number = AutoMovieGeometryMath.radians(size);
  const share: number = size === 0 ? 0 : AutoMovieGeometryMath.sin(angle) / size;
  const across: IAutoMovieVector3 = V.cross(axis, side);
  const turned: IAutoMovieVector3 = V.addScaled(V.addScaled(V.scale(axis, AutoMovieGeometryMath.cos(angle)), side, y * share), across, -x * share);
  const [first, second] = [V.dot(turned, from), V.dot(turned, V.cross(pole, from))];
  const azimuth: number = AutoMovieGeometryMath.positiveModulo(AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(second, first)), TURN);
  return {
    angle: AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(first, second), V.dot(turned, pole))),
    azimuth,
    most: mostAt(rows, azimuth),
  };
}

/** The greatest angle at an azimuth from 0 to a whole turn, linear between the rows. */
function mostAt(rows: readonly IAutoMovieRigJointBall.IReach[], azimuth: number): number {
  const next: number = rows.findIndex(({ at }): boolean => at > azimuth);
  const [before, after] = [rows[(next <= 0 ? rows.length : next) - 1]!, rows[Math.max(next, 0)]!];
  const span: number = AutoMovieGeometryMath.positiveModulo(after.at - before.at, TURN);
  if (span === 0) return before.most;
  return before.most + ((after.most - before.most) * AutoMovieGeometryMath.positiveModulo(azimuth - before.at, TURN)) / span;
}

import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";
import { PARALLEL } from "./PARALLEL";
import { pointAxis } from "./pointAxis";

/**
 * Read the signed angle about an axis of the first frame, from an axis of the first frame to one of
 * the second, with its first rate and, where the second rates are given, its second one, in radians.
 *
 * The angle lies within half a turn. Whoever follows it adds the whole turns.
 *
 * @param about Unit axis of the first frame, not parallel to `axisA`.
 * @returns `null` where the axis stands parallel to `about`, where no angle exists.
 */
export function readTurn(
  { axes, axesRate }: ITrackEnd,
  bend: ITrackBend | null,
  axisA: IAutoMovieVector3,
  axisB: IAutoMovieVector3,
  about: IAutoMovieVector3,
): readonly [angle: number, rate: number, bend: number] | null {
  const { addScaled, cross, dot, normalize } = AutoMovieGeometryVector3;
  const x: IAutoMovieVector3 = normalize(
    addScaled(axisA, about, -dot(axisA, about)),
  );
  const y: IAutoMovieVector3 = cross(about, x);
  const flat = (values: Float64Array): readonly [number, number] => {
    const seen: IAutoMovieVector3 = pointAxis(values, axisB);
    return [dot(seen, x), dot(seen, y)];
  };
  const [px, py] = flat(axes);
  const square: number = px * px + py * py;
  if (square <= PARALLEL * PARALLEL) return null;
  const [vx, vy] = flat(axesRate);
  const rate: number = (px * vy - py * vx) / square;
  const [ax, ay] = bend ? flat(bend.axes) : [0, 0];
  return [
    AutoMovieGeometryMath.atan2(py, px),
    rate,
    // u'' = (cross(Q, Q'') - 2 u' Q . Q') / |Q|^2
    (px * ay - py * ax - 2 * rate * (px * vx + py * vy)) / square,
  ];
}

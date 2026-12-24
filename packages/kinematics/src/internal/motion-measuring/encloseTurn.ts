import {
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEnclosed } from "./IEnclosed";
import type { ITrackSpan } from "./ITrackSpan";
import { commonRange } from "./commonRange";
import { controlRange } from "./controlRange";
import { dotRange } from "./dotRange";
import { lengthRange } from "./lengthRange";
import { mixControls } from "./mixControls";
import { pointAxis } from "./pointAxis";
import { pointAxisControls } from "./pointAxisControls";
import { rateControls } from "./rateControls";
import { speedRange } from "./speedRange";
import { squareRange } from "./squareRange";

/**
 * Enclose the signed angle about an axis of the first frame, from an axis of the first
 * frame to one of the second, or its first or second rate, in radians.
 *
 * The angle at the begin lies within half a turn, and the one at the end follows it, so
 * whoever adds spans to each other gets a turn of any length. The answer is `null` for a
 * span in which the axis could stand parallel to `about`, where no angle exists, or in
 * which it could go round.
 *
 * @param about Unit axis of the first frame, not parallel to `axisA`.
 */
export function encloseTurn(
  span: ITrackSpan,
  axisA: IAutoMovieVector3,
  axisB: IAutoMovieVector3,
  about: IAutoMovieVector3,
  order: 0 | 1 | 2,
): IEnclosed | null {
  const { seconds, axesErrors: [e0, e1, e2] } = span;
  const { addScaled, cross, dot, normalize } = AutoMovieGeometryVector3;
  const { atan2, cos, sin } = AutoMovieGeometryMath;
  const x: IAutoMovieVector3 = normalize(
    addScaled(axisA, about, -dot(axisA, about)),
  );
  const y: IAutoMovieVector3 = cross(about, x);
  const flat = (
    axis: readonly (readonly number[])[],
  ): readonly (readonly number[])[] => [
    mixControls(axis, x),
    mixControls(axis, y),
  ];
  const plane: readonly (readonly number[])[] = flat(
    pointAxisControls(span.axes, axisB),
  );
  const [px, py] = plane;
  const first: number = atan2(py![0]!, px![0]!);
  const deltas: readonly number[] = px!.map(
    (value: number, index: number): number =>
      atan2(
        px![0]! * py![index]! - py![0]! * value,
        px![0]! * value + py![0]! * py![index]!,
      ),
  );
  const middle: number = first +
    (Math.min(...deltas) +
    Math.max(...deltas)) / 2;
  const toward: readonly number[] = px!.map(
    (value: number, index: number): number => cos(middle) * value + sin(middle) * py![index]!,
  );
  const near: number = Math.min(...toward);
  const last: number = first + deltas[3]!;

  // How far the axis can turn in the plane, from its least distance to `about`.
  const from: IAutoMovieVector3 = pointAxis(span.begin.axes, axisB);
  const to: IAutoMovieVector3 = pointAxis(span.end.axes, axisB);
  const away = (d: IAutoMovieVector3): number => AutoMovieGeometryVector3.angleBetween(
    about,
    d,
  );
  const [low, high] = speedRange(away(from), away(to), span.turning * seconds);
  const least: number = low > 0 && high < Math.PI
    ? Math.min(sin(low), sin(high))
    : 0;
  const travel: number = least > 0
    ? (span.turning * seconds) / least
    : Infinity;

  const known: boolean = near > e0;
  if (!known && travel >= Math.PI) return null;
  if (order === 0) {
    const widen: number = known
      ? atan2(e0, Math.sqrt(near * near - e0 * e0))
      : 0;
    const byCubic: Range = known
      ? controlRange(
          deltas.map((one: number): number => first + one),
          widen,
        )
      : [-Infinity, Infinity];
    const range: Range = travel < Math.PI
      ? commonRange(byCubic, speedRange(first, last, travel))
      : byCubic;
    return { least: range[0], most: range[1], first, last };
  }

  const length: Range = lengthRange(plane, e0);
  if (length[0] <= 0) return null;
  const { divideOutwardIntervals, addOutwardIntervals, multiplyOutwardIntervals } = AutoMovieGeometryOutwardIntervalOperations;
  const square: Range = squareRange(length);
  const quarter = (
    one: readonly (readonly number[])[],
  ): readonly (readonly number[])[] => [
    one[1]!,
    one[0]!.map((value: number): number => -value),
  ];
  const rates: readonly (readonly number[])[] = rateControls(plane, seconds);
  // cross(Q, Q') = Q . (Q'y, -Q'x)
  const rate: Range = divideOutwardIntervals(
    dotRange(plane, e0, quarter(rates), e1),
    square,
  );
  const rateAt = (axes: Float64Array, axesRate: Float64Array): number => {
    const d: IAutoMovieVector3 = pointAxis(axes, axisB);
    const r: IAutoMovieVector3 = pointAxis(axesRate, axisB);
    const [dx, dy] = [dot(d, x), dot(d, y)];
    return (dx * dot(r, y) - dy * dot(r, x)) / (dx * dx + dy * dy);
  };
  const rateFrom: number = rateAt(span.begin.axes, span.begin.axesRate);
  const rateTo: number = rateAt(span.end.axes, span.end.axesRate);
  if (order === 1)
    return { least: rate[0], most: rate[1], first: rateFrom, last: rateTo };

  // u'' = (cross(Q, Q'') - 2 u' Q . Q') / |Q|^2
  const bends: readonly (readonly number[])[] = rateControls(rates, seconds);
  const bend: Range = divideOutwardIntervals(
    addOutwardIntervals(
      dotRange(plane, e0, quarter(bends), e2),
      multiplyOutwardIntervals(
        [-2, -2],
        multiplyOutwardIntervals(rate, dotRange(plane, e0, rates, e1)),
      ),
    ),
    square,
  );
  const bendAt = (index: 0 | 1, turning: number): number => {
    const at: number = 3 * index;
    const [qx, qy, vx, vy] = [
      px![at]!,
      py![at]!,
      rates[0]![2 * index]!,
      rates[1]![2 * index]!,
    ];
    return (qx * bends[1]![index]! -
      qy * bends[0]![index]! -
      2 * turning * (qx * vx +
      qy * vy)) /
      (qx * qx +
      qy * qy);
  };
  return {
    least: bend[0],
    most: bend[1],
    first: bendAt(0, rateFrom),
    last: bendAt(1, rateTo),
  };
}

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;

import type { IAutoMovieVector3 } from "@automovie/interface";

import { scale, subtract } from "../vectors/vector3";
import { hangingCurve } from "./hangingCurve";

/** A line that hangs between two points. */
export interface IHangingSpan {
  /** Points on it, both ends included. */
  readonly points: readonly IAutoMovieVector3[];

  /** Unit direction in which it leaves the first point. */
  readonly from: IAutoMovieVector3;

  /** Unit direction in which it meets the last one. */
  readonly to: IAutoMovieVector3;
}

/**
 * Hang a limp line of an even weight between two points, down along `-Y`.
 *
 * The curve is `y = a cosh(u)` with `u = x / a`. Equal steps of `u` miss it by the same
 * distance everywhere, `a du² / 8`, since the curve is as much longer in a step as it is
 * less bent there.
 *
 * @param length Length of the line, more than the distance, metres.
 * @param within Greatest distance of a chord from the curve, metres.
 */
export function hangSpan(
  start: IAutoMovieVector3, end: IAutoMovieVector3, length: number, within: number,
): IHangingSpan {
  const rise: number = end.y - start.y;
  const wide: number = Math.hypot(end.x - start.x, end.z - start.z);
  const flat: number = Math.sqrt((length - rise) * (length + rise));
  // A distance that is lost in the rounding of the length leaves two parts straight down.
  if (wide <= FOLDED * length) {
    const bottom: IAutoMovieVector3 = {
      x: (start.x + end.x) / 2,
      y: Math.min(start.y, end.y) - (length - Math.abs(rise)) / 2,
      z: (start.z + end.z) / 2,
    };
    return {
      points: [start, bottom, end],
      from: { x: 0, y: -1, z: 0 },
      to: { x: 0, y: 1, z: 0 },
    };
  }
  const half: number = hangingCurve(flat / wide);
  if (!half) {
    const way: IAutoMovieVector3 = scale(subtract(end, start), 1 / Math.hypot(wide, rise));
    return { points: [start, end], from: way, to: way };
  }
  const size: number = wide / (2 * half);
  const middle: number = Math.asinh(rise / flat);
  const [first, last] = [middle - half, middle + half];
  const count: number = Math.max(1, Math.ceil(2 * half / Math.min(TURN, Math.sqrt(8 * within / size))));
  const points: IAutoMovieVector3[] = [start];
  for (let i: number = 1; i < count; ++i) {
    const step: number = 2 * half * (i / count);
    const share: number = i / count;
    points.push({
      x: start.x + share * (end.x - start.x),
      // cosh(first + step) - cosh(first), without the loss of a flat curve.
      y: start.y + 2 * size * Math.sinh(first + step / 2) * Math.sinh(step / 2),
      z: start.z + share * (end.z - start.z),
    });
  }
  points.push(end);
  const along = (u: number): IAutoMovieVector3 => ({
    x: (end.x - start.x) / wide / Math.cosh(u),
    y: Math.tanh(u),
    z: (end.z - start.z) / wide / Math.cosh(u),
  });
  return { points, from: along(first), to: along(last) };
}

/** The share of a length that counts as no distance. */
const FOLDED: number = 1e-12;

/** Most radians from one chord to the next, the twenty degrees of every other round edge. */
const TURN: number = Math.PI / 9;

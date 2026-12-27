import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  expBinary64,
  hypotBinary64,
  logBinary64,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { scale, subtract } from "../vectors/vector3";
import type { IHangingSpan } from "./IHangingSpan";
import { hangingCurve } from "./hangingCurve";

/**
 * Hang a limp line of an even weight between two points, down along `-Y`.
 *
 * The curve is `y = a cosh(u)` with `u = x / a`. Over a step d centred at m,
 * linear interpolation misses vertically by at most a d² cosh(|m| + d/2) / 8.
 * The chord slope is sinh(m) sinh(d/2)/(d/2), so the perpendicular error
 * is at most a d² exp(d/2) / 8. Shorten the quadratic step by exp(-d/4).
 *
 * @param length Length of the line, more than the distance, metres.
 * @param within Greatest distance of a chord from the curve, metres.
 */
export function hangSpan(
  start: IAutoMovieVector3, end: IAutoMovieVector3, length: number, within: number,
): IHangingSpan {
  const rise: number = end.y - start.y;
  const wide: number = hypotBinary64(end.x - start.x, end.z - start.z);
  const flat: number = Math.sqrt((length - rise) * (length + rise));
  // A distance that is lost in the rounding of the length leaves two parts straight down.
  if (wide <= weldDistance(length)) {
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
    const way: IAutoMovieVector3 = scale(
      subtract(end, start),
      1 / hypotBinary64(wide, rise),
    );
    return { points: [start, end], from: way, to: way };
  }
  const size: number = wide / (2 * half);
  const middle: number = asinhBinary64(rise / flat);
  const [first, last] = [middle - half, middle + half];
  const stepBound: number = Math.sqrt(8 * within / size);
  const step: number = Math.min(
    TURN,
    stepBound * expBinary64(-Math.min(TURN, stepBound) / 4),
  );
  const count: number = Math.max(1, Math.ceil(2 * half / step));
  const points: IAutoMovieVector3[] = [start];
  for (let i: number = 1; i < count; ++i) {
    const step: number = 2 * half * (i / count);
    const share: number = i / count;
    points.push({
      x: start.x + share * (end.x - start.x),
      // cosh(first + step) - cosh(first), without the loss of a flat curve.
      y: start.y + 2 * size * sinhBinary64(first + step / 2) * sinhBinary64(step / 2),
      z: start.z + share * (end.z - start.z),
    });
  }
  points.push(end);
  const along = (u: number): IAutoMovieVector3 => {
    const cosh: number = coshBinary64(u);
    return {
      x: (end.x - start.x) / wide / cosh,
      y: tanhBinary64(u),
      z: (end.z - start.z) / wide / cosh,
    };
  };
  return { points, from: along(first), to: along(last) };
}

function sinhBinary64(x: number): number {
  return Math.abs(x) < 1e-4
    ? x * (1 + (x * x) / 6 * (1 + (x * x) / 20))
    : (expBinary64(x) - expBinary64(-x)) / 2;
}

function coshBinary64(x: number): number {
  return (expBinary64(x) + expBinary64(-x)) / 2;
}

function tanhBinary64(x: number): number {
  const a: number = Math.abs(x);
  const value: number = a < 1e-4
    ? a * (1 - (a * a) / 3 * (1 - (2 * a * a) / 5))
    : (1 - expBinary64(-2 * a)) / (1 + expBinary64(-2 * a));
  return x < 0 ? -value : value;
}

function asinhBinary64(x: number): number {
  const a: number = Math.abs(x);
  const value: number = a < 1e-4
    ? a * (1 - (a * a) / 6)
    : logBinary64(a + hypotBinary64(a, 1));
  return x < 0 ? -value : value;
}

/** Most radians from one chord to the next, the twenty degrees of every other round edge. */
const TURN: number = Math.PI / 9;

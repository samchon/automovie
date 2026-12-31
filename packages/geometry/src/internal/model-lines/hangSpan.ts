import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  expBinary64,
  hypotBinary64,
  logBinary64,
} from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import { scale } from "../vectors/vector3";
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
 * @param share Share of the opening within which it is solved.
 */
export function hangSpan(
  start: IAutoMovieVector3, end: IAutoMovieVector3, length: number, within: number,
  share: number = Math.max(Number.EPSILON, within / (32 * length)),
): IHangingSpan {
  const sx: number = start.x;
  const sy: number = start.y;
  const sz: number = start.z;
  const ex: number = end.x;
  const ey: number = end.y;
  const ez: number = end.z;
  const dx: number = ex - sx;
  const rise: number = ey - sy;
  const dz: number = ez - sz;
  const wide: number = hypotBinary64(dx, dz);
  const flat: number = Math.sqrt((length - rise) * (length + rise));
  // A distance that is lost in the rounding of the length leaves two parts straight down.
  if (wide <= weldDistance(length)) {
    const bottom: IAutoMovieVector3 = {
      x: (sx + ex) / 2,
      y: Math.min(sy, ey) - (length - Math.abs(rise)) / 2,
      z: (sz + ez) / 2,
    };
    return {
      start,
      end,
      length,
      points: [start, bottom, end],
      from: { x: 0, y: -1, z: 0 },
      to: { x: 0, y: 1, z: 0 },
    };
  }
  const half: number = hangingCurve(flat / wide, share);
  if (!half) {
    const way: IAutoMovieVector3 = scale(
      { x: dx, y: rise, z: dz },
      1 / hypotBinary64(wide, rise),
    );
    return { start, end, length, points: [start, end], from: way, to: way };
  }
  const size: number = wide / (2 * half);
  const middle: number = asinhBinary64(rise / flat);
  const [first, last] = [middle - half, middle + half];
  let drawn: readonly IAutoMovieVector3[] | undefined;
  const ux: number = dx / wide;
  const uz: number = dz / wide;
  const along = (u: number): IAutoMovieVector3 => {
    const cosh: number = coshBinary64(u);
    return {
      x: ux / cosh,
      y: tanhBinary64(u),
      z: uz / cosh,
    };
  };
  return {
    start,
    end,
    length,
    from: along(first),
    to: along(last),
    get points(): readonly IAutoMovieVector3[] {
      drawn ??= draw();
      return drawn;
    },
  };

  function draw(): readonly IAutoMovieVector3[] {
    const stepBound: number = Math.sqrt(8 * within / size);
    const step: number = Math.min(
      TURN,
      stepBound * expBinary64(-Math.min(TURN, stepBound) / 4),
    );
    const count: number = Math.max(1, Math.ceil(2 * half / step));
    const points: IAutoMovieVector3[] = [start];
    if (count > 1) {
      // Certified geometric recurrence for `exp(first + i * h)` and `exp(i * h)` with `h = half / count`:
      // accumulates at most ~1 ULP relative error per step, so height error stays within
      // `wide * count * Number.EPSILON * (1 + sinh(|last|) / half)`. Keep the Taylor series
      // branch for small arguments and fall back to direct exponentials whenever the certified
      // bound is not safely below `within`.
      const stepHalf: number = half / count;
      const g: number = expBinary64(stepHalf);
      const eFirst: number = expBinary64(first);
      const eHalf: number = Math.abs(last) <= 700 ? expBinary64(Math.abs(last)) : Infinity;
      const sinhLastBound: number = eHalf < Infinity ? (eHalf - 1 / eHalf) / 2 : Infinity;
      const errorBound: number =
        wide * count * Number.EPSILON * (1 + sinhLastBound / half) * 4;
      const useRecurrence: boolean =
        g > 0 &&
        g < Infinity &&
        eFirst > 1e-150 &&
        eFirst < 1e150 &&
        eHalf < 1e150 &&
        errorBound < within * 1e-3;
      if (useRecurrence) {
        let eMid: number = eFirst;
        let eStep: number = 1;
        for (let i: number = 1; i < count; ++i) {
          eMid *= g;
          eStep *= g;
          const halfStep: number = stepHalf * i;
          const midArg: number = first + halfStep;
          const share: number = i / count;
          const sinhMid: number =
            Math.abs(midArg) < 1e-4
              ? midArg * (1 + (midArg * midArg) / 6 * (1 + (midArg * midArg) / 20))
              : (eMid - 1 / eMid) / 2;
          const sinhHalf: number =
            halfStep < 1e-4
              ? halfStep * (1 + (halfStep * halfStep) / 6 * (1 + (halfStep * halfStep) / 20))
              : (eStep - 1 / eStep) / 2;
          points.push({
            x: sx + share * dx,
            // cosh(first + 2*halfStep) - cosh(first), without the loss of a flat curve.
            y: sy + 2 * size * sinhMid * sinhHalf,
            z: sz + share * dz,
          });
        }
      } else {
        for (let i: number = 1; i < count; ++i) {
          const stepAt: number = 2 * half * (i / count);
          const share: number = i / count;
          points.push({
            x: sx + share * dx,
            // cosh(first + step) - cosh(first), without the loss of a flat curve.
            y: sy + 2 * size * sinhBinary64(first + stepAt / 2) * sinhBinary64(stepAt / 2),
            z: sz + share * dz,
          });
        }
      }
    }
    points.push(end);
    return points;
  }
}

// The exponential of the magnitude is at least 1, so its reciprocal keeps its digits.
function sinhBinary64(x: number): number {
  const a: number = Math.abs(x);
  if (a < 1e-4) return x * (1 + (x * x) / 6 * (1 + (x * x) / 20));
  const growth: number = expBinary64(a);
  const value: number = (growth - 1 / growth) / 2;
  return x < 0 ? -value : value;
}

function coshBinary64(x: number): number {
  const growth: number = expBinary64(Math.abs(x));
  return (growth + 1 / growth) / 2;
}

function tanhBinary64(x: number): number {
  const a: number = Math.abs(x);
  if (a < 1e-4) return x * (1 - (a * a) / 3 * (1 - (2 * a * a) / 5));
  const decay: number = expBinary64(-2 * a);
  const value: number = (1 - decay) / (1 + decay);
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

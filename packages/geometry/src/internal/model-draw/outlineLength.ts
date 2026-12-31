import type {
  IAutoMovieModelSolve,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64, logBinary64, writeSineCosine } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { incompleteSecondKind } from "../special-functions/ellipticIntegrals/incompleteSecondKind";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";
import type { IOutlineRun } from "./IOutlineRun";

const TINY_ANGLE: number = powerOfTwo(-500);
const SCALE_UP: number = powerOfTwo(600);
const SCALE_DOWN: number = powerOfTwo(-600);
const GL4_NODES: readonly number[] = [
  -0.8611363115940526,
  -0.33998104358485626,
  0.33998104358485626,
  0.8611363115940526,
];
const GL4_WEIGHTS: readonly number[] = [
  0.34785484513745385,
  0.6521451548625461,
  0.6521451548625461,
  0.34785484513745385,
];
const SHORT_ARC_RAD: number = 1e-6;
const DIRECTION: Float64Array = new Float64Array(2);

/**
 * Length once round a closed outline of corners and arcs, along the true curves.
 *
 * @param fixed Arcs that stay the same from call to call, each measured by the first one only.
 */
export function outlineLength(
  outline: readonly (IAutoMovieVector2 | IAutoMovieModelSolve.IArc)[],
  fixed?: Map<IAutoMovieModelSolve.IArc, IOutlineRun | undefined>,
): number {
  const runs: IOutlineRun[] = outline.map((entry): IOutlineRun => {
    if (!("center" in entry)) return { start: entry, end: entry, length: 0 };
    const known: IOutlineRun | undefined = fixed?.get(entry);
    if (known !== undefined) return known;
    const run: IOutlineRun = arcRun(entry);
    if (fixed?.has(entry)) fixed.set(entry, run);
    return run;
  });
  let total: number = 0;
  runs.forEach(({ end, length }: IOutlineRun, index: number): void => {
    const { start }: IOutlineRun = runs[(index + 1) % runs.length]!;
    total += length + hypotBinary64(start.x - end.x, start.y - end.y);
  });
  return total;
}

/** Exact integral of `|sin(t)|` over `[lowDeg, highDeg]` split at multiples of 180 degrees. */
function degenerateLineIntegral(lowDeg: number, highDeg: number): number {
  let total: number = 0;
  let a: number = lowDeg;
  while (a < highDeg) {
    const nextStop: number = (Math.floor(a / 180) + 1) * 180;
    const b: number = Math.min(highDeg, nextStop);
    const halfSpan: number = 0.5 * (b - a) * RADIAN;
    const mid: number = (a + 0.5 * (b - a)) * RADIAN;
    writeSineCosine(halfSpan, DIRECTION, 0);
    const sinHalf: number = Math.abs(DIRECTION[0]!);
    writeSineCosine(mid, DIRECTION, 0);
    const sinMid: number = Math.abs(DIRECTION[0]!);
    // |cos(a) - cos(b)| = 2 * |sin((b - a)/2)| * |sin((a + b)/2)| without 1 - cos cancellation.
    total += 2 * sinHalf * sinMid;
    a = b;
  }
  return total;
}

/** Antiderivative of `sqrt(u^2 + r^2)` for small `u >= 0` near a speed minimum. */
function vertexAntiderivative(u: number, r: number): number {
  if (u <= 0) return 0;
  if (r === 0) return 0.5 * u * u;
  const h: number = hypotBinary64(u, r);
  return 0.5 * (u * h + r * r * logBinary64((u + h) / r));
}

function arcRun({ center, radii, from, to }: IAutoMovieModelSolve.IArc): IOutlineRun {
  const rx: number = radii.x;
  const ry: number = radii.y;
  if (rx < 0 || ry < 0)
    throw new RangeError("An arc of an outline has no negative semi-axis");
  const turn: number = Math.abs(to - from);
  if (turn > 360)
    throw new RangeError("An arc of an outline turns at most once round");
  const cx: number = center.x;
  const cy: number = center.y;
  const at = (angle: number): IAutoMovieVector2 => {
    const absAngle: number = Math.abs(angle);
    if (absAngle > 0 && absAngle < TINY_ANGLE) {
      // For tiny angles (< 2^-500 deg), cos(theta) = 1 and sin(theta) = theta to > 1000 bits;
      // scale before converting to radians so huge radii * subnormal degrees do not underflow.
      const dy: number =
        ry > 1
          ? (ry * SCALE_DOWN) * ((angle * SCALE_UP) * RADIAN)
          : ry * (angle * RADIAN);
      return { x: cx + rx, y: cy + dy };
    }
    writeSineCosine(angle * RADIAN, DIRECTION, 0);
    return {
      x: cx + rx * DIRECTION[1]!,
      y: cy + ry * DIRECTION[0]!,
    };
  };
  const start: IAutoMovieVector2 = at(from);
  const major: number = Math.max(rx, ry);
  if (major === 0 || turn === 0) return { start, end: start, length: 0 };
  const minor: number = Math.min(rx, ry);
  const ratio: number = minor / major;
  // Use complementary 1 - ratio^2 near a line (guaranteed <= 1) and factored difference near a circle.
  const m: number =
    ratio <= 0.5
      ? 1 - ratio * ratio
      : Math.min(1, ((major - minor) / major) * (1 + ratio));
  if (turn === 360) {
    return {
      start,
      end: start,
      length: 4 * major * secondKind(m),
    };
  }
  const end: IAutoMovieVector2 = at(to);
  if (rx === ry) {
    const length: number =
      turn < TINY_ANGLE && major > 1
        ? (major * SCALE_DOWN) * ((turn * SCALE_UP) * RADIAN)
        : major * (turn * RADIAN);
    return { start, end, length };
  }
  const lowDeg: number = Math.min(from, to);
  const highDeg: number = Math.max(from, to);
  // Degenerate line ellipse (minor === 0): exact half-angle closed form split at speed zeros.
  if (minor === 0) {
    const lineShift: number = rx >= ry ? 0 : 90;
    const unitLen: number = degenerateLineIntegral(
      lowDeg - lineShift,
      highDeg - lineShift,
    );
    const length: number =
      unitLen < TINY_ANGLE && major > 1
        ? (major * SCALE_DOWN) * (unitLen * SCALE_UP)
        : major * unitLen;
    return { start, end, length };
  }
  if (turn < TINY_ANGLE) {
    // Near any fixed angle, speed is constant to > 500 bits across a span < 2^-500 deg.
    const midDeg: number = lowDeg + 0.5 * turn;
    let speedUnit: number;
    if (Math.abs(midDeg) < TINY_ANGLE) {
      speedUnit = ry / major;
    } else {
      writeSineCosine(midDeg * RADIAN, DIRECTION, 0);
      speedUnit = hypotBinary64((rx / major) * DIRECTION[0]!, (ry / major) * DIRECTION[1]!);
    }
    const length: number =
      major > 1
        ? (major * SCALE_DOWN) * (speedUnit * ((turn * SCALE_UP) * RADIAN))
        : major * speedUnit * (turn * RADIAN);
    return { start, end, length };
  }
  const turnRad: number = turn * RADIAN;
  if (turnRad < SHORT_ARC_RAD) {
    // Integrate unit-scaled speed so huge radii * small turn never overflow before scaling.
    // Split at multiples of 90 degrees so no sub-arc crosses a speed minimum (vertex).
    const sx: number = rx / major;
    const sy: number = ry / major;
    const vertexShift: number = rx >= ry ? 0 : 90;
    let unitTotal: number = 0;
    let a: number = lowDeg;
    while (a < highDeg) {
      const nextStop: number = (Math.floor(a / 90) + 1) * 90;
      const b: number = Math.min(highDeg, nextStop);
      const spanRad: number = (b - a) * RADIAN;
      // Distance in radians from the nearest speed minimum (multiples of 180 deg after shift).
      const dA: number = Math.abs(((a - vertexShift) % 180 + 270) % 180 - 90) * RADIAN;
      const dB: number = Math.abs(((b - vertexShift) % 180 + 270) % 180 - 90) * RADIAN;
      const u1: number = Math.min(dA, dB);
      const u2: number = Math.max(dA, dB);
      if (u2 <= 1e-4 && ratio < u2) {
        // Near a sharp vertex with tiny ratio, sin(u) = u to > 12 digits; use exact antiderivative.
        unitTotal +=
          vertexAntiderivative(u2, ratio) - vertexAntiderivative(u1, ratio);
      } else {
        const midRad: number = (a + 0.5 * (b - a)) * RADIAN;
        const halfRad: number = 0.5 * spanRad;
        let part: number = 0;
        for (let i: number = 0; i < GL4_NODES.length; ++i) {
          writeSineCosine(midRad + halfRad * GL4_NODES[i]!, DIRECTION, 0);
          const s: number = hypotBinary64(sx * DIRECTION[0]!, sy * DIRECTION[1]!);
          part += GL4_WEIGHTS[i]! * (halfRad * s);
        }
        unitTotal += part;
      }
      a = b;
    }
    return { start, end, length: major * unitTotal };
  }
  // Shift angle so speed(u) = major * sqrt(1 - m * sin^2(u)):
  // when rx >= ry, speed(t) = major * sqrt(1 - m * cos^2(t)) = major * sqrt(1 - m * sin^2(t - 90)).
  const shift: number = rx >= ry ? 90 : 0;
  const uLow: number = lowDeg - shift;
  const uHigh: number = highDeg - shift;
  const qLow: number = Math.floor(uLow / 90);
  const qHigh: number = Math.floor(uHigh / 90);
  const remLow: number = uLow - 90 * qLow;
  const remHigh: number = uHigh - 90 * qHigh;
  if (remLow === 0 && remHigh === 0) {
    return { start, end, length: (qHigh - qLow) * major * secondKind(m) };
  }
  const needQuarter: boolean =
    qLow !== qHigh || (qLow & 1) !== 0 || (qHigh & 1) !== 0;
  const quarterVal: number = needQuarter ? secondKind(m) : 0;
  const fromZero = (q: number, rem: number): number => {
    if (rem === 0) return q * quarterVal;
    return (q & 1) === 0
      ? q * quarterVal + incompleteSecondKind(rem * RADIAN, m)
      : (q + 1) * quarterVal - incompleteSecondKind((90 - rem) * RADIAN, m);
  };
  const length: number = major * (fromZero(qHigh, remHigh) - fromZero(qLow, remLow));
  return { start, end, length };
}

const RADIAN: number = Math.PI / 180;

import type {
  IAutoMovieModelSolve,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64, writeSineCosine } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { incompleteSecondKind } from "../special-functions/ellipticIntegrals/incompleteSecondKind";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";

const TINY_ANGLE: number = powerOfTwo(-500);
const SCALE_UP: number = powerOfTwo(600);
const SCALE_DOWN: number = powerOfTwo(-600);
const GL2_SHIFT: number = 1 / Math.sqrt(3);
const SHORT_ARC_RAD: number = 1e-6;
const DIRECTION: Float64Array = new Float64Array(2);

/** Length once round a closed outline of corners and arcs, along the true curves. */
export function outlineLength(
  outline: readonly (IAutoMovieVector2 | IAutoMovieModelSolve.IArc)[],
): number {
  const runs: IRun[] = outline.map((entry): IRun =>
    "center" in entry ? arcRun(entry) : { start: entry, end: entry, length: 0 },
  );
  let total: number = 0;
  runs.forEach(({ end, length }: IRun, index: number): void => {
    const { start }: IRun = runs[(index + 1) % runs.length]!;
    total += length + hypotBinary64(start.x - end.x, start.y - end.y);
  });
  return total;
}

/** One entry of an outline with the places at which it begins and ends. */
interface IRun {
  readonly start: IAutoMovieVector2;
  readonly end: IAutoMovieVector2;
  readonly length: number;
}

function arcRun({ center, radii, from, to }: IAutoMovieModelSolve.IArc): IRun {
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
  // ((major - minor) / major) * (1 + minor / major) avoids 1 - ratio^2 cancellation near circles.
  const m: number = ((major - minor) / major) * (1 + ratio);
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
  if (turn < TINY_ANGLE) {
    // Near any fixed angle, speed is constant to > 500 bits across a span < 2^-500 deg.
    const midDeg: number = lowDeg + 0.5 * turn;
    let speed: number;
    if (Math.abs(midDeg) < TINY_ANGLE) {
      speed = ry;
    } else {
      writeSineCosine(midDeg * RADIAN, DIRECTION, 0);
      speed = hypotBinary64(rx * DIRECTION[0]!, ry * DIRECTION[1]!);
    }
    const length: number =
      speed > 1
        ? (speed * SCALE_DOWN) * ((turn * SCALE_UP) * RADIAN)
        : speed * (turn * RADIAN);
    return { start, end, length };
  }
  const turnRad: number = turn * RADIAN;
  if (turnRad < SHORT_ARC_RAD) {
    // 2-point Gauss-Legendre avoids subtraction cancellation on ultra-short elliptic arcs.
    const midRad: number = (lowDeg + 0.5 * turn) * RADIAN;
    const halfRad: number = 0.5 * turnRad;
    const delta: number = halfRad * GL2_SHIFT;
    writeSineCosine(midRad - delta, DIRECTION, 0);
    const s0: number = hypotBinary64(rx * DIRECTION[0]!, ry * DIRECTION[1]!);
    writeSineCosine(midRad + delta, DIRECTION, 0);
    const s1: number = hypotBinary64(rx * DIRECTION[0]!, ry * DIRECTION[1]!);
    return { start, end, length: halfRad * (s0 + s1) };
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

import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

const { swingOf } = AutoMovieGeometryRigRoomOperations;

/**
 * Measure a swing by the one at the border in the same direction from the middle.
 *
 * It is 0 in the middle, 1 at the border and grows evenly along each direction. Without a measured border it is
 * the share of the way. The share of a measured one counts from its pole, which need not be the middle, so the
 * swing at the border is searched along the direction.
 *
 * Stopping separates visual angular accuracy (`tolerance.angle`, degrees — a stage share of the
 * caller's coordinate allowance) from the dimensionless share guard (`tolerance.share` — sized
 * below `keepSwings`'s `1e-6` border rounding slack so an on-border swing never falsely triggers
 * a rest). Both are checked against the first-order output error bound from `swingOf`'s analytic
 * outward derivative, and the offset-pole fallback uses safeguarded bracketed Newton on `[low, high]`.
 */
export function swingSize(
  ball: IAutoMovieRigJointBall,
  bounds: AutoMovieGeometryRigRoomOperations.ISwingBounds,
  x: number,
  y: number,
  tolerance: ISwingSizeTolerance = DEFAULT_TOLERANCE,
): ISwingSize {
  if (x === 0 && y === 0) return { size: 0, slope: { x: 0, y: 0 } };
  const own: AutoMovieGeometryRigRoomOperations.ISwingShare = swingOf(
    ball,
    bounds,
    x,
    y,
  );
  if (ball.border === undefined)
    return { size: own.share, slope: own.slopes[0] ?? { x: 0, y: 0 } };
  const angleTol: number = tolerance.angle > 0 ? tolerance.angle : DEFAULT_TOLERANCE.angle;
  const shareTol: number = tolerance.share > 0 ? tolerance.share : DEFAULT_TOLERANCE.share;
  const distance: number = AutoMovieGeometryMath.hypot(x, y);
  const dx: number = x / distance;
  const dy: number = y / distance;
  const within = (
    sample: AutoMovieGeometryRigRoomOperations.ISwingShare,
    deg: number,
  ): boolean => {
    const s = sample.slopes[0];
    const alongDeg: number = s === undefined ? 0 : s.x * dx + s.y * dy;
    if (alongDeg <= 0) return false;
    const miss: number = Math.abs(1 - sample.share);
    return miss <= angleTol * alongDeg && miss <= shareTol * deg * alongDeg;
  };
  let at: AutoMovieGeometryRigRoomOperations.ISwingShare = own;
  let shrunk: number = 1;
  // Track the tightest certified inward (share <= 1) and outward (share > 1)
  // distances and their readings along the ray so an offset-pole fallback reuses them.
  let bestLow: number = at.share <= 1 ? distance : -1;
  let bestLowAt: AutoMovieGeometryRigRoomOperations.ISwingShare | null =
    at.share <= 1 ? own : null;
  let bestHigh: number = at.share > 1 ? distance : 180;
  let bestHighAt: AutoMovieGeometryRigRoomOperations.ISwingShare | null =
    at.share > 1 ? own : null;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const deg: number = shrunk * distance;
    if (within(at, deg)) break;
    const slope = at.slopes[0];
    const along: number = slope === undefined ? 0 : slope.x * x + slope.y * y;
    if (along <= 0) break;
    const next: number = shrunk + (1 - at.share) / along;
    if (next <= 0 || next === shrunk || next * distance > 180) break;
    shrunk = next;
    const nextDeg: number = shrunk * distance;
    at = swingOf(ball, bounds, x * shrunk, y * shrunk);
    if (at.share <= 1) {
      if (nextDeg > bestLow) {
        bestLow = nextDeg;
        bestLowAt = at;
      }
    } else if (nextDeg < bestHigh || bestHighAt === null) {
      bestHigh = nextDeg;
      bestHighAt = at;
    }
  }
  // A ray towards an offset pole first loses share, then gains it on the
  // far side. A zero or negative derivative there is not a stop. Refine the
  // certified bracket [low, high] with safeguarded Newton using swingOf's
  // analytic slope, falling back to bisection whenever Newton leaves the
  // bracket or stalls across a border corner.
  if (!within(at, shrunk * distance)) {
    const onRay = (degrees: number): AutoMovieGeometryRigRoomOperations.ISwingShare =>
      swingOf(ball, bounds, degrees * dx, degrees * dy);
    let low: number = bestLow;
    let lowAt: AutoMovieGeometryRigRoomOperations.ISwingShare | null = bestLowAt;
    if (low < 0) {
      const origin = onRay(0);
      if (origin.share <= 1) {
        low = 0;
        lowAt = origin;
      }
    }
    let high: number = bestHigh;
    let highAt: AutoMovieGeometryRigRoomOperations.ISwingShare | null = bestHighAt;
    if (low >= 0 && highAt === null) {
      const outer = onRay(high);
      if (outer.share > 1) highAt = outer;
    }
    if (low >= 0 && highAt !== null && low < high) {
      let curDeg: number = high;
      let curAt: AutoMovieGeometryRigRoomOperations.ISwingShare = highAt;
      if (lowAt !== null) {
        const lowSlope = lowAt.slopes[0];
        const lowAlong: number =
          lowSlope === undefined ? 0 : lowSlope.x * dx + lowSlope.y * dy;
        const highSlope = highAt.slopes[0];
        const highAlong: number =
          highSlope === undefined ? 0 : highSlope.x * dx + highSlope.y * dy;
        if (
          lowAlong > 0 &&
          (highAlong <= 0 || Math.abs(1 - lowAt.share) < Math.abs(1 - highAt.share))
        ) {
          curDeg = low;
          curAt = lowAt;
        }
      }
      let prevSpan: number = high - low;
      let slowSteps: number = 0;
      let found: boolean = false;
      for (let iter: number = 0; iter < BRACKET_ROUNDS; ++iter) {
        const degTol: number = Math.min(angleTol, shareTol * Math.max(1, low));
        if (high - low <= degTol) break;
        const slope = curAt.slopes[0];
        const alongDeg: number =
          slope === undefined ? 0 : slope.x * dx + slope.y * dy;
        // Without a usable slope the step lies outside of the bracket, which is then halved.
        const newton: number =
          alongDeg > 0 && slowSteps < 2
            ? curDeg + (1 - curAt.share) / alongDeg
            : Infinity;
        const nextDeg: number =
          newton > low && newton < high ? newton : (low + high) / 2;
        if (nextDeg <= low || nextDeg >= high) break;
        const cand: AutoMovieGeometryRigRoomOperations.ISwingShare = onRay(nextDeg);
        if (cand.share <= 1) {
          low = nextDeg;
          lowAt = cand;
        } else {
          high = nextDeg;
          highAt = cand;
        }
        curDeg = nextDeg;
        curAt = cand;
        if (within(cand, nextDeg)) {
          shrunk = nextDeg / distance;
          at = cand;
          found = true;
          break;
        }
        const span: number = high - low;
        slowSteps = span > 0.5 * prevSpan ? slowSteps + 1 : 0;
        prevSpan = span;
      }
      if (!found) {
        const lowSlope = lowAt?.slopes[0];
        const lowAlong: number =
          lowSlope === undefined ? 0 : lowSlope.x * dx + lowSlope.y * dy;
        const edge: number = low > 0 && lowAlong > 0 ? low : high;
        const edgeAt: AutoMovieGeometryRigRoomOperations.ISwingShare =
          edge === low && lowAt !== null ? lowAt : highAt;
        shrunk = edge / distance;
        at = edgeAt;
      }
    } else {
      // No outward crossing is established. Preserve the actual reading
      // rather than inferring a border at the current swing.
      return { size: own.share, slope: own.slopes[0] ?? { x: 0, y: 0 } };
    }
  }
  const size: number = 1 / shrunk;
  const slope = at.slopes[0] ?? { x: 0, y: 0 };
  const along: number = slope.x * x + slope.y * y;
  return along > 0
    ? {
        size,
        slope: { x: (size * slope.x) / along, y: (size * slope.y) / along },
      }
    : { size, slope: { x: 0, y: 0 } };
}

/** Rounds after which a smooth Newton border solve has converged. */
const ROUNDS: number = 8;

/**
 * Cap of the bracketed search for offset-pole borders. The bracket halves at least once in
 * three rounds, so this many close it to its tolerance before the cap is reached.
 */
const BRACKET_ROUNDS: number = 192;

/**
 * Default caller-derived stopping tolerances:
 * - `angle = 5e-3 deg`: 10% stage share of a 0.05 deg angular fit allowance.
 * - `share = 1e-7`: 10x tighter than `keepSwings`'s `1e-6` hard-border rounding guard.
 */
const DEFAULT_TOLERANCE: ISwingSizeTolerance = {
  angle: 5e-3,
  share: 1e-7,
};

/** Stopping tolerances for border root finding along a swing ray. */
interface ISwingSizeTolerance {
  /** Angular border error budget, degrees. */
  readonly angle: number;

  /** Dimensionless relative size/share guard at the border. */
  readonly share: number;
}

/** Size of a swing, with its change for one degree of each number. */
interface ISwingSize {
  readonly size: number;
  readonly slope: { readonly x: number; readonly y: number };
}

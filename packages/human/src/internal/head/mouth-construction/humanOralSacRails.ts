import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { humanMouthVestibuleWall } from "../mouth/humanMouthVestibuleWall";

/** Bracket width tolerance (mm) matching the original bisection stopping rule. */
const ORAL_SAC_RAIL_TOLERANCE_MM: number = 1e-9;

/**
 * Solve `ahead(s) = 0` on `[low, high]` where `fLow <= 0` and `fHigh > 0`
 * using safeguarded Brent's method (`brentq`: inverse quadratic interpolation
 * or secant with guaranteed bisection fallback) until the bracket width is at
 * most `ORAL_SAC_RAIL_TOLERANCE_MM`.
 *
 * @see https://github.com/scipy/scipy/blob/e29dcb65a204/scipy/optimize/Zeros/brentq.c
 */
function solveBracketedRoot(
  ahead: (station: number) => number,
  low: number,
  fLow: number,
  high: number,
  fHigh: number,
): number {
  // Bisect first so the selected half agrees with the original sac cut.
  // On that half, interpolate the three samples by the Newton quadratic
  // from Algorithm 748 (Alefeld, Potra & Shi, 1995). The vestibule itself
  // is piecewise quadratic. Solve the interpolant directly for its rising
  // crossing with a cancellation-free root, then certify on the real wall.
  const middle: number = (low + high) / 2;
  const fMiddle: number = ahead(middle);
  if (fMiddle === 0) return middle;
  const outside: number = fMiddle > 0 ? high : low;
  const fOutside: number = fMiddle > 0 ? fHigh : fLow;
  if (fMiddle > 0) {
    high = middle;
    fHigh = fMiddle;
  } else {
    low = middle;
    fLow = fMiddle;
  }
  const slope: number = (fHigh - fLow) / (high - low);
  const quadratic: number =
    ((fOutside - fHigh) / (outside - high) - slope) / (outside - low);
  const linear: number = slope - quadratic * (high - low);
  const delta: number = Math.sqrt(linear * linear - 4 * quadratic * fLow);
  const candidate: number =
    linear >= 0
      ? low - (2 * fLow) / (linear + delta)
      : low + (delta - linear) / (2 * quadratic);
  if (candidate > low && candidate < high) {
    const residual: number = ahead(candidate);
    if (residual === 0) return candidate;
    if (residual > 0) {
      high = candidate;
      fHigh = residual;
    } else {
      low = candidate;
      fLow = residual;
    }
  }
  let a: number = low;
  let fa: number = fLow;
  let b: number = high;
  let fb: number = fHigh;
  let c: number = a;
  let fc: number = fa;
  let d: number = b - a;
  let e: number = d;

  for (let iter: number = 0; iter < 64; ++iter) {
    if ((fb > 0 && fc > 0) || (fb <= 0 && fc <= 0)) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol: number = ORAL_SAC_RAIL_TOLERANCE_MM / 2;
    const mid: number = (c - b) / 2;
    if (Math.abs(mid) <= tol || fb === 0) return b;

    if (Math.abs(e) >= tol && Math.abs(fa) > Math.abs(fb)) {
      const s: number = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * mid * s;
        q = 1 - s;
      } else {
        const qRatio: number = fa / fc;
        const rRatio: number = fb / fc;
        p =
          s *
          (2 * mid * qRatio * (qRatio - rRatio) - (b - a) * (rRatio - 1));
        q = (qRatio - 1) * (rRatio - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      const minBound: number = Math.min(
        3 * mid * q - Math.abs(tol * q),
        Math.abs(e * q),
      );
      if (2 * p < minBound) {
        e = d;
        d = p / q;
      } else {
        d = mid;
        e = d;
      }
    } else {
      d = mid;
      e = d;
    }

    a = b;
    fa = fb;
    if (Math.abs(d) > tol) b += d;
    else b += mid > 0 ? tol : -tol;
    fb = ahead(b);
  }
  return (b + c) / 2;
}

/**
 * Where the mouth's band meets the sac, at even phases round the sac: the
 * station at which the sac reaches back to the vestibule's front wall
 * (`humanMouthVestibuleWall`), found by safeguarded Brent root
 * finding between the frontmost cavity section and the front pole.
 *
 * @param surface The sac's surface, station mm and phase radians.
 * @param mouth The mouth.
 * @param back The frontmost cavity section's station, mm.
 * @param front The front pole's station, mm.
 * @param count Rails round the sac.
 * @returns Each rail's distance back from the front pole, metres.
 */
export function humanOralSacRails(
  surface: IAutoMovieSolidSurface,
  mouth: IAutoMovieHumanOralAnatomy,
  back: number,
  front: number,
  count: number,
): number[] {
  const limit: number = front - 1e-6;
  const out: number[] = new Array<number>(count);

  for (let k: number = 0; k < count; ++k) {
    const phase: number = (2 * Math.PI * k) / count;
    function ahead(station: number): number {
      let p: readonly [number, number, number];
      if (surface.point !== undefined) {
        const sampled: IAutoMovieResult<
          AutoMovieVector3Tuple,
          IAutoMovieGeometryError,
          null
        > = surface.point(station, phase);
        if (!sampled.success)
          throw new Error(
            `oral sac rail sample failed at (${station}, ${phase}): ${sampled.errors.map((err: IAutoMovieGeometryError): string => err.reason).join("; ")}`,
          );
        p = sampled.value;
      } else {
        const sampled: IAutoMovieResult<
          IAutoMovieSolidSurface.IJet,
          IAutoMovieGeometryError,
          null
        > = surface.jet(station, phase);
        if (!sampled.success)
          throw new Error(
            `oral sac rail sample failed at (${station}, ${phase}): ${sampled.errors.map((err: IAutoMovieGeometryError): string => err.reason).join("; ")}`,
          );
        p = sampled.value.p;
      }
      return p[0] - humanMouthVestibuleWall(mouth, p[2]);
    }

    // The sac can cross the vestibule wall more than once. A bracket from
    // the preceding phase biases the selected root by traversal direction,
    // so mirrored sections must start from the same anatomical interval.
    const fLow: number = ahead(back);
    const fHigh: number = ahead(limit);
    const root: number =
      fLow >= 0
        ? back
        : fHigh <= 0
          ? limit
          : solveBracketedRoot(ahead, back, fLow, limit, fHigh);
    out[k] = (front - root) / 1000;
  }
  return out;
}

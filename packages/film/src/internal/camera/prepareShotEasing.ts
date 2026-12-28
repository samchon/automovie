import {
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieShotEasing } from "@automovie/interface";

/**
 * Bind the curve of one key to the next. It maps the elapsed share of time to
 * the share of the way, both in `[0, 1]`. Null means that a control point lies
 * outside that square.
 *
 * Because `x1, x2 in [0, 1]` makes `B_x(u) = a u^3 + b u^2 + c u` monotone on
 * `[0, 1]`, the unique real root in `[0, 1]` is found directly in closed form
 * (Cardano / Viète cubic formula, quadratic or linear for degenerate leading
 * coefficients) with at most one Newton polish step instead of iterative
 * Newton-bisection.
 *
 * @reference [W3C CSS Easing Functions Level 1](https://www.w3.org/TR/css-easing-1/#cubic-bezier-easing-functions):
 *   cubic Bezier timing function on `[0, 1]^2`
 */
export function prepareShotEasing(
  easing: IAutoMovieShotEasing = "linear",
): ((share: number) => number) | null {
  if (typeof easing === "string")
    return AutoMovieGeometryKeyframesOperations.prepareEase(easing);
  const { x1, y1, x2, y2 } = easing;
  if (
    x1 < 0 ||
    x1 > 1 ||
    y1 < 0 ||
    y1 > 1 ||
    x2 < 0 ||
    x2 > 1 ||
    y2 < 0 ||
    y2 > 1
  )
    return null;

  // Identity diagonal: B_y(u) === B_x(u) === share.
  if (x1 === y1 && x2 === y2)
    return (share: number): number => (share <= 0 ? 0 : share >= 1 ? 1 : share);

  const ax: number = 1 - 3 * x2 + 3 * x1;
  const bx: number = 3 * x2 - 6 * x1;
  const cx: number = 3 * x1;
  const ay: number = 1 - 3 * y2 + 3 * y1;
  const by: number = 3 * y2 - 6 * y1;
  const cy: number = 3 * y1;

  function evalY(u: number): number {
    return ((ay * u + by) * u + cy) * u;
  }

  function polishCubic(u: number, share: number): number {
    let next: number = u;
    for (let step: number = 0; step < 2; ++step) {
      const err: number = ((ax * next + bx) * next + cx) * next - share;
      if (Math.abs(err) <= POLISH_TOLERANCE) break;
      const slope: number = (3 * ax * next + 2 * bx) * next + cx;
      if (slope <= POLISH_TOLERANCE) break;
      const candidate: number = next - err / slope;
      if (candidate < 0 || candidate > 1) break;
      next = candidate;
    }
    return next;
  }

  // Degenerate or near-quadratic cubic: solve the quadratic directly and apply
  // at most two Newton polish steps on the full cubic so small |ax| avoids
  // catastrophic cancellation in b/(3a).
  if (Math.abs(ax) <= CUBIC_EPSILON) {
    if (Math.abs(bx) <= CUBIC_EPSILON) {
      return (share: number): number => {
        if (share <= 0) return 0;
        if (share >= 1) return 1;
        const u0: number = cx > 0 ? Math.min(1, Math.max(0, share / cx)) : share;
        return evalY(polishCubic(u0, share));
      };
    }
    const twoB: number = 2 * bx;
    const fourB: number = 4 * bx;
    const cSq: number = cx * cx;
    return (share: number): number => {
      if (share <= 0) return 0;
      if (share >= 1) return 1;
      const rootDisc: number = Math.sqrt(Math.max(0, cSq + fourB * share));
      const u0: number = Math.min(
        1,
        Math.max(
          0,
          cx >= 0 ? (2 * share) / (cx + rootDisc) : (-cx + rootDisc) / twoB,
        ),
      );
      return evalY(polishCubic(u0, share));
    };
  }

  // Precompute depressed-cubic invariants for t^3 + p t + q(share) = 0, u = t - b/(3a).
  const bOver3a: number = bx / (3 * ax);
  const p: number = (3 * ax * cx - bx * bx) / (3 * ax * ax);
  const pOver3: number = p / 3;
  const pOver3Cubed: number = pOver3 * pOver3 * pOver3;
  const halfQBase: number =
    (2 * bx * bx * bx - 9 * ax * bx * cx) / (54 * ax * ax * ax);
  const inv2a: number = 1 / (2 * ax);
  const r: number = pOver3 < 0 ? Math.sqrt(-pOver3) : 0;
  const twoR: number = 2 * r;
  const invR3: number = r > 0 ? 1 / (r * r * r) : 0;
  const twoPiOver3: number = (2 * Math.PI) / 3;

  return (share: number): number => {
    if (share <= 0) return 0;
    if (share >= 1) return 1;
    const halfQ: number = halfQBase - share * inv2a;
    const disc: number = halfQ * halfQ + pOver3Cubed;
    let u: number;
    if (disc >= 0) {
      const s: number = Math.sqrt(disc);
      u = signedCbrt(-halfQ + s) + signedCbrt(-halfQ - s) - bOver3a;
    } else {
      const phi: number =
        AutoMovieGeometryMath.acos(
          AutoMovieGeometryMath.clamp(-halfQ * invR3, -1, 1),
        ) / 3;
      const u0: number = twoR * AutoMovieGeometryMath.cos(phi) - bOver3a;
      const u1: number =
        twoR * AutoMovieGeometryMath.cos(phi + twoPiOver3) - bOver3a;
      const u2: number =
        twoR * AutoMovieGeometryMath.cos(phi - twoPiOver3) - bOver3a;
      // Pick the unique root lying in [0, 1] (with tiny rounding margin).
      if (u0 >= -ROOT_MARGIN && u0 <= 1 + ROOT_MARGIN) u = u0;
      else if (u1 >= -ROOT_MARGIN && u1 <= 1 + ROOT_MARGIN) u = u1;
      else u = u2;
    }
    if (u < 0) u = 0;
    else if (u > 1) u = 1;
    return evalY(polishCubic(u, share));
  };
}

function signedCbrt(value: number): number {
  if (value === 0) return 0;
  return value < 0
    ? -AutoMovieGeometryMath.pow(-value, 1 / 3)
    : AutoMovieGeometryMath.pow(value, 1 / 3);
}

const CUBIC_EPSILON: number = 1e-7;
const ROOT_MARGIN: number = 1e-9;
const POLISH_TOLERANCE: number = 1e-14;

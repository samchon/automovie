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
  return prepareShotEasingWith(easing, AutoMovieGeometryMath);
}

/**
 * Internal seam exposing easing math operations so unit experiments can count
 * exact trigonometric, root-candidate and polish work without global spies.
 */
export function prepareShotEasingWith(
  easing: IAutoMovieShotEasing,
  math: {
    readonly acos: (x: number) => number;
    readonly cos: (x: number) => number;
    readonly pow: (base: number, exp: number) => number;
    readonly clamp: (value: number, min: number, max: number) => number;
    readonly onPolish?: () => void;
  } = AutoMovieGeometryMath,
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

  /**
   * Certify |B_y(u) - B_y(u_exact)| <= EASING_Y_BUDGET (1e-3, i.e. <= 0.1%
   * traverse and <= 0.18 deg over a 180 deg turn) before running Newton polish.
   * Since |B_x''(u)| <= 6 and |B_y'(u)| <= 3 on [0, 1]^2, when
   * 12 * |err| <= slope^2 and 6 * |err| <= EASING_Y_BUDGET * slope, the
   * output error is strictly bounded without performing a Newton step. Near
   * flat inflections (slope -> 0) the guard stays false so polish still runs.
   */
  function polishCubic(u: number, share: number): number {
    let next: number = u;
    for (let step: number = 0; step < 2; ++step) {
      const err: number = ((ax * next + bx) * next + cx) * next - share;
      const absErr: number = Math.abs(err);
      if (absErr === 0) break;
      const slope: number = (3 * ax * next + 2 * bx) * next + cx;
      if (
        12 * absErr <= slope * slope &&
        6 * absErr <= EASING_Y_BUDGET * slope
      )
        break;
      if (slope <= SINGULAR_SLOPE_FLOOR) break;
      math.onPolish?.();
      const candidate: number = next - err / slope;
      if (candidate < 0 || candidate > 1) break;
      next = candidate;
    }
    return next;
  }

  // Degenerate or near-quadratic cubic: solve the quadratic directly and skip
  // Newton polish whenever the certified output-error bound already holds.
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

  return (share: number): number => {
    if (share <= 0) return 0;
    if (share >= 1) return 1;
    const halfQ: number = halfQBase - share * inv2a;
    const disc: number = halfQ * halfQ + pOver3Cubed;
    let u: number;
    if (disc >= 0) {
      const s: number = Math.sqrt(disc);
      u =
        signedCbrt(-halfQ + s, math) +
        signedCbrt(-halfQ - s, math) -
        bOver3a;
    } else {
      // Priority-order single-cosine Viète evaluation: phi in [0, pi/3] has
      // sin(phi) >= 0, so testing u0 first stops after 1 cos, and u1/u2 derive
      // from -0.5*cos(phi) +/- (sqrt(3)/2)*sqrt(1 - cos^2(phi)) with 0 extra cos.
      const phi: number = math.acos(math.clamp(-halfQ * invR3, -1, 1)) / 3;
      const cosPhi: number = math.cos(phi);
      const u0: number = twoR * cosPhi - bOver3a;
      if (u0 >= -ROOT_MARGIN && u0 <= 1 + ROOT_MARGIN) {
        u = u0;
      } else {
        const sinPhi: number = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
        const halfCos: number = -0.5 * cosPhi;
        const root3Sin: number = HALF_SQRT3 * sinPhi;
        const u1: number = twoR * (halfCos - root3Sin) - bOver3a;
        if (u1 >= -ROOT_MARGIN && u1 <= 1 + ROOT_MARGIN) {
          u = u1;
        } else {
          u = twoR * (halfCos + root3Sin) - bOver3a;
        }
      }
    }
    if (u < 0) u = 0;
    else if (u > 1) u = 1;
    return evalY(polishCubic(u, share));
  };
}

function signedCbrt(
  value: number,
  math: { readonly pow: (base: number, exp: number) => number },
): number {
  if (value === 0) return 0;
  return value < 0 ? -math.pow(-value, 1 / 3) : math.pow(value, 1 / 3);
}

const CUBIC_EPSILON: number = 1e-7;
const ROOT_MARGIN: number = 1e-9;
const HALF_SQRT3: number = Math.sqrt(3) * 0.5;
/**
 * Certified easing output-share budget (`1e-3`): guarantees <= 0.1% position,
 * focus or size traverse error (well inside 0.5%) and <= 0.18 deg over a full
 * 180 deg rotation (well inside 0.5 deg).
 */
const EASING_Y_BUDGET: number = 1e-3;
const SINGULAR_SLOPE_FLOOR: number = 1e-14;

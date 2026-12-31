import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieVector2,
} from "@automovie/interface";

import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { firstKind } from "../special-functions/ellipticIntegrals/firstKind";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";

/**
 * Invert the strictly increasing perimeter for a known horizontal radius.
 *
 * Newton's steps run on `sqrt(q^2 - x^2)` for the quarter length `q`, which grows almost straight with
 * the radius from a flat ellipse to a tall one, where `q` itself starts level. The two radii bracket
 * every step, and a step that leaves the bracket halves it. The perimeter uses the integral of
 * `ovalSection`, and the result meets it within two roundings. On a nearly flat ellipse that leaves
 * more room for the radius, because the perimeter hardly depends on it there.
 *
 * @reference S. Ramanujan, "Modular equations and approximations to pi", Quarterly Journal of
 *   Mathematics 45 (1914): the perimeter `pi (3 (a + b) - sqrt((3 a + b) (a + 3 b)))`, solved for the
 *   start
 * @reference [DLMF 19.12.2](https://dlmf.nist.gov/19.12): the integral near a flat ellipse
 * @reference [DLMF 19.4](https://dlmf.nist.gov/19.4): the derivative of the integral
 */
export function ellipseAxes(
  { radii }: Pick<IAutoMovieModelEllipticArc, "radii">,
): IAutoMovieVector2 {
  const x: number = radii.x;
  if (x <= 0) throw new RangeError("Expected a positive X radius");
  if ("y" in radii) {
    if (radii.y <= 0) throw new RangeError("Expected a positive Y radius");
    return radii;
  }
  const quarter: number = radii.perimeter / 4;
  if (quarter <= x)
    throw new RangeError("The perimeter must exceed twice the horizontal diameter");
  if (quarter === Math.PI / 2 * x) return { x, y: x };
  const u: number = x / quarter;
  const wantedNorm: number = Math.sqrt(1 - u) * Math.sqrt(1 + u);
  let low: number = 0;
  let high: number = quarter;
  const guess: number = startOf(x, quarter, wantedNorm);
  let y: number = guess > low && guess < high ? guess : low + (high - low) / 2;
  let best: number = y;
  let least: number = Infinity;
  for (let step: number = 0; step < STEPS; ++step) {
    const major: number = Math.max(x, y);
    const ratio: number = Math.min(x, y) / major;
    const rest: number = ratio * ratio;
    const second: number = secondKind(1 - rest);
    const value: number = major * second;
    const miss: number = value - quarter;
    const absMiss: number = Math.abs(miss);
    if (absMiss < least) {
      least = absMiss;
      best = y;
    }
    if (miss === 0) break;
    if (miss < 0) low = y;
    else high = y;
    let rate: number;
    if (rest === 0) {
      rate = y < x ? 0 : 1;
    } else {
      const slope: number = slopeOf(1 - rest, rest, second);
      // How fast the quarter length grows with the radius that is sought.
      rate = y < x ? ratio * slope : second - rest * slope;
    }
    const vNorm: number = value / quarter;
    const reachedNorm: number =
      Math.sqrt(Math.max(0, vNorm - u)) * Math.sqrt(vNorm + u);
    // A level perimeter gives no Newton step, so the bracket is halved.
    const next: number =
      rate > 0
        ? reachedNorm > 0
          ? y -
            (miss / rate) *
              ((vNorm + 1) / vNorm) *
              (reachedNorm / (reachedNorm + wantedNorm))
          : y - miss / rate
        : low;
    const clamped: number =
      next > low && next < high ? next : low + (high - low) / 2;
    if (clamped === low || clamped === high || clamped === y) break;
    if (
      absMiss <= CLOSE * quarter &&
      Math.abs(clamped - y) <= Number.EPSILON * Math.max(y, clamped)
    )
      break;
    y = clamped;
  }
  return { x, y: best };
}

/** Radius at which the steps start, from `x`, `quarter`, and `sqrt(1 - (x / quarter)^2)`. */
function startOf(x: number, quarter: number, wantedNorm: number): number {
  const u: number = x / quarter;
  const flat: number = wantedNorm / u;
  if (flat < FLAT) {
    // quarter^2 - x^2 = y^2 (ln(4 x / y) - 1 / 2) near a flat ellipse, taken twice.
    const once: number = Math.sqrt(logBinary64(4 / flat) - 0.5);
    return (quarter * wantedNorm) / Math.sqrt(logBinary64((4 * once) / flat) - 0.5);
  }
  // Ramanujan's perimeter, squared to a quadratic of the radius, in quarter lengths.
  const p: number = 4 / Math.PI;
  return quarter *
    ((3 * p - 4 * u + Math.sqrt(3 * p * p + 12 * p * u - 20 * u * u)) / 6);
}

/** `(K(m) - E(m)) / m`, by its series where the two integrals cancel. */
function slopeOf(m: number, rest: number, second: number): number {
  return m < CANCELS
    ? (Math.PI / 4) * (1 + m * (3 / 8 + (m * 15) / 64))
    : (firstKind(rest) - second) / m;
}

/** Share of the quarter length that counts as met once the radius itself settles to one rounding. */
const CLOSE: number = 2 * Number.EPSILON;

/** Parameter below which the next term of the series, 175/1024 `m^3`, is lost in rounding. */
const CANCELS: number = 1e-6;

/** `sqrt(quarter^2 - x^2) / x` below which the logarithm starts nearer than Ramanujan's perimeter. */
const FLAT: number = 0.5;

/** Upper bound on safeguarded Newton/bisection steps, enough for full binary64 bisection if needed. */
const STEPS: number = 64;

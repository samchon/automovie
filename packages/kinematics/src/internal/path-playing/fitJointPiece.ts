import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";

import type { IWayJoint } from "../way-playing/IWayJoint";

/**
 * Fit the two end states in the same time if their Hermite cubic breaks a joint limit.
 *
 * Orient velocity so its mean exceeds the mean of its endpoints p and q by d.
 * When the velocity must turn, its greatest value at time t under acceleration
 * bound a is min(p + at, V, q + a(h − t)).
 * Integrating this envelope gives the least a that covers the displacement. Its two
 * ramps meet directly or at a cruise. A clock that already violates a limit at an
 * endpoint or needs more acceleration than the rig allows remains a timing conflict.
 *
 * @reference [Hauser and Ng-Thow-Hing](https://motion.cs.illinois.edu/papers/icra10-smoothing.pdf#page=4):
 *   fixed-duration minimum-acceleration interpolation, equations 6 and 7.
 */
export function fitJointPiece(
  cubic: Float64Array,
  h: number,
  { speed = Infinity, acceleration = Infinity }: Pick<IWayJoint, "speed" | "acceleration">,
): IRamps | null {
  if (speed === Infinity && acceleration === Infinity) return null;
  const gain: number = Math.max(
    Math.abs(2 * cubic[2]!),
    Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(cubic, 0, h)),
  );
  const range = AutoMovieGeometryCubicPieceOperations.cubicRange(cubic, 0, 0, h, 1);
  if (gain <= acceleration && Math.max(-range.least, range.greatest) <= speed)
    return null;
  // For a cubic the excess of mean speed over mean endpoint speed is −c₃h²/2.
  const sign: number = cubic[3]! < 0 ? 1 : -1;
  const d: number = Math.abs(cubic[3]!) * h * h / 2;
  const p: number = sign * cubic[1]!;
  const q: number = sign * AutoMovieGeometryCubicPieceOperations.cubicRate(cubic, 0, h);
  const mean: number = (p + q) / 2;
  if (
    d === 0 ||
    Math.max(Math.abs(p), Math.abs(q)) > speed ||
    mean + d >= speed
  )
    return null;
  const times: number[] = [];
  const coefficients: number[] = [];
  const delta = new Float64Array(4);
  let error: number = 0;
  let position: number = cubic[0]!;
  const append = (
    from: number,
    to: number,
    rate: number,
    push: number,
  ): void => {
    if (to <= from) return;
    const span: number = to - from;
    times.push(from);
    coefficients.push(position, sign * rate, sign * push / 2, 0);
    delta[0] = AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, from) - position;
    delta[1] = AutoMovieGeometryCubicPieceOperations.cubicRate(cubic, 0, from) - sign * rate;
    delta[2] = (AutoMovieGeometryCubicPieceOperations.cubicAcceleration(cubic, 0, from) - sign * push) / 2;
    delta[3] = cubic[3]!;
    const miss = AutoMovieGeometryCubicPieceOperations.cubicRange(delta, 0, 0, span, 0);
    error = Math.max(error, -miss.least, miss.greatest);
    position += sign * span * (rate + span * push / 2);
  };
  // With one switch at t, the two accelerations must be m + 2d/t and
  // m − 2d/(h − t). Keep their signs alike whenever the limits permit.
  // The switch nearest the middle minimizes the larger departure from m.
  const difference: number = q - p;
  const m: number = difference / h;
  const upper: number = difference > 0 ? acceleration : 0;
  const lower: number = difference < 0 ? -acceleration : 0;
  if (lower < m && m < upper) {
    const early: number = 2 * d / (upper - m);
    const late: number = h - 2 * d / (m - lower);
    if (early <= late) {
      const at: number = Math.min(late, Math.max(early, h / 2));
      const a: number = at === early ? upper : m + 2 * d / at;
      const b: number = at === late ? lower : m - 2 * d / (h - at);
      append(0, at, p, a);
      append(at, h, p + at * a, b);
      return { times, coefficients, error };
    }
  }

  // The end velocities alone cannot enclose the needed area.
  const change: number = 2 * d + AutoMovieGeometryMath.hypot(2 * d, difference);
  let peak: number = mean + change / 2;
  let gainNeeded: number = change / h;
  let first: number = (h + difference / gainNeeded) / 2;
  let last: number = first;
  const cap: number = (sign === 1 ? range.greatest <= 0 : range.least >= 0)
    ? 0
    : speed;
  if (peak > cap) {
    const up: number = cap - p;
    const down: number = cap - q;
    gainNeeded = (up * up + down * down) / (2 * h * (cap - mean - d));
    peak = cap;
    first = up / gainNeeded;
    last = h - down / gainNeeded;
  }
  if (gainNeeded > acceleration) return null;
  append(0, first, p, gainNeeded);
  append(first, last, peak, 0);
  append(last, h, peak, -gainNeeded);
  return { times, coefficients, error };
}

/** Times relative to the start of a piece, with one quadratic starting at each. */
interface IRamps {
  readonly times: readonly number[];
  readonly coefficients: readonly number[];
  readonly error: number;
}

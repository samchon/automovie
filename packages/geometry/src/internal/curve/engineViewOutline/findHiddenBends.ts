import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { sinBinary64 } from "../../binary64/binary64Operations";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { readOutlinePolynomial } from "../engineViewOutlineRead/readOutlinePolynomial";
import { at } from "../engineViewParameter/at";
import { station } from "../engineViewParameter/station";
import { spanCoefficients } from "./spanCoefficients";

/**
 * Stations that part an outline so finely that no bend hides from four places of a piece.
 *
 * In any stretch between two neighbours of these stations and the knots, the cubic of the station
 * through both ends and both quarters misses the outline by at most `within`. A drawing that
 * compares a stretch with its chord at both quarters then sees all but that much of its bend. A
 * cubic of the station added to the outline, as a section line adds it, changes nothing.
 *
 * The pieces are halved in the outline's own coordinate, so they shorten towards a pole.
 */
export function findHiddenBends(
  outline: IAutoMovieViewOutline.IOutline,
  from: number,
  to: number,
  within: number,
): number[] {
  const { parameter } = outline;
  // Between its knots a natural outline of the station is such a cubic itself.
  if (parameter === undefined && outline.hermite === undefined) return [];
  const { xs } = outline.spline;
  const start: number = at(parameter, from);
  const end: number = at(parameter, to);
  const stations: number[] = [];

  /** Halve the piece from `low` to `high` of a polynomial over the share of a width past an origin. */
  function divide(
    row: readonly number[],
    origin: number,
    width: number,
    low: number,
    high: number,
  ): void {
    const middle: number = low + (high - low) / 2;
    if (middle <= low || middle >= high) return;
    const ahead: readonly number[] = expandAt(row, (low - origin) / width, (high - low) / width);
    const range: number = ahead.reduce((sum, value) => sum + Math.abs(value), 0);
    // The cubic of a function misses it by 4/3 of its range at most.
    if ((4 / 3) * range <= within || overflowsBinary64(range)) return;
    const [opens, closes] = touchesPoles(parameter, low, high);
    if (opens !== closes) {
      const away: readonly number[] = opens
        ? ahead
        : expandAt(row, (high - origin) / width, (low - high) / width);
      if (missAtPole(away, parameter?.type === "angle" ? high - low : 0) <= within) return;
    } else if (!opens && missOffPoles(ahead, parameter, low, high) <= within) return;
    divide(row, origin, width, low, middle);
    stations.push(station(parameter, middle));
    divide(row, origin, width, middle, high);
  }

  // A station just past a pole reads as the pole, where the outline starts to move.
  const [opens, closes] = touchesPoles(parameter, start, end);
  if (opens) stations.push(station(parameter, start));
  for (let i: number = -1; i < xs.length; ++i) {
    const low: number = i < 0 ? start : Math.max(start, xs[i]!);
    const high: number = i + 1 < xs.length ? Math.min(end, xs[i + 1]!) : end;
    if (low >= high) continue;
    if (i >= 0 && i + 1 < xs.length)
      divide(spanCoefficients(outline, i), xs[i]!, xs[i + 1]! - xs[i]!, low, high);
    // Beyond the knots the outline follows the tangent of its own coordinate.
    else
      divide(
        [readOutlinePolynomial(outline, i < 0 ? xs[0]! : xs.at(-1)!)[1] * (high - low)],
        low,
        high - low,
        low,
        high,
      );
  }
  if (closes) stations.push(station(parameter, end));
  return stations;
}

/** Whether a piece starts and whether it ends at a pole, where the coordinate stands still. */
function touchesPoles(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  low: number,
  high: number,
): readonly [boolean, boolean] {
  if (parameter === undefined) return [false, false];
  if (parameter.type === "angle") return [low <= 0, high >= Math.PI];
  return parameter.end === "bottom" ? [low <= 0, false] : [false, high >= 0];
}

/** Coefficients of a polynomial without a constant term, from the first power up, about another place and over another width. */
function expandAt(
  row: readonly number[],
  place: number,
  width: number,
): readonly number[] {
  const terms: number[] = [0, ...row];
  for (let i: number = 0; i < terms.length; ++i)
    for (let k: number = terms.length - 2; k >= i; --k)
      terms[k] = terms[k]! + place * terms[k + 1]!;
  let power: number = 1;
  return terms.slice(1).map((term: number): number => {
    power *= width;
    return term * power;
  });
}

/**
 * Bound of the miss on a piece that leaves a pole, from its powers away from there.
 *
 * With `z` as the root of the station's way from the pole, the cubic misses `z` by less than a
 * tenth of its own range, and even powers of `z` not at all up to the sixth. The angle is `z` as the
 * chord `2 sin (x / 2)`, with less than `x^3 / 24` beside it, and its square is `z^2` with less than
 * `x^4 / 12`. The cubic misses any rest by 8/3 of its size at most.
 *
 * @param angle The width of a piece over an angle, and zero over a root.
 */
function missAtPole(powers: readonly number[], angle: number): number {
  const [first, second = 0, ...higher] = powers.map(Math.abs);
  const curl: number = angle * angle;
  const rest: number = higher.reduce((sum, value) => sum + value, 0);
  return first! / 10 + (8 / 3) * (rest + (curl * first!) / 24 + (curl * second) / 12);
}

/**
 * Bound of the miss on a piece that touches no pole, or both, from its powers.
 *
 * A cubic through both ends and both quarters of a width `h` misses by `h^4 / 384` of the fourth
 * derivative at most. For a station of rate `k w(x)`, with `w` as the sine of an angle or as a root
 * itself, that derivative is at most `(q4 / w^4 + 6 q3 / w^5 + 15 q2 / w^6 + 15 q1 / w^7) / k^4`.
 */
function missOffPoles(
  powers: readonly number[],
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  low: number,
  high: number,
): number {
  /** Bound of a derivative over the piece's own share. */
  const most = (order: number): number =>
    powers.reduce((sum, value, i) => {
      let factor: number = 1;
      for (let k: number = 0; k < order; ++k) factor *= i + 1 - k;
      return sum + factor * Math.abs(value);
    }, 0);
  if (parameter === undefined) return most(4) / 384;
  const width: number = high - low;
  const middle: number = low + width / 2;
  // The sine is least at an end of the piece, as it bends one way from pole to pole.
  const [least, advance]: readonly [number, number] =
    parameter.type === "angle"
      ? [
          Math.min(sinBinary64(low), sinBinary64(high)),
          2 * sinBinary64(middle) * sinBinary64(width / 2),
        ]
      : [Math.min(Math.abs(low), Math.abs(high)), Math.abs(middle) * width];
  const stretch: number = advance / (width * least);
  const steep: number = width / least;
  const square: number = stretch * stretch;
  return (
    (square * square *
      (most(4) + steep * (6 * most(3) + steep * (15 * most(2) + steep * 15 * most(1))))) /
    384
  );
}

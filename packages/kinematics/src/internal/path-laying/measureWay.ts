import {
  AutoMovieGeometryCurve,
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveLengthMeasurement64,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IWayMetres } from "./IWayMetres";

/**
 * Half units by which rounding can move the length of one piece, relative to the sum of its
 * terms.
 *
 * Moving the controls of a Bezier piece moves its length by at most the sum of the changes of
 * their steps, which is below 24. The mean rates of a single axis stay below 60, and a straight
 * piece below 8.
 */
const OPERATIONS = 64;

/**
 * The metres of a way from its begin at each of its knots, with a bound of their error.
 *
 * A straight piece and a piece on a single axis between its reversals have a closed form. Any
 * other piece is one Bezier span, whose length Geometry integrates to a proven bound. Each such
 * piece may add an equal share of the tolerance that the pieces before it left.
 *
 * @param tolerance Metres by which the length may be off.
 */
export function measureWay(
  { times, coefficients }: IAutoMovieStagedCurve,
  tolerance: number,
): IWayMetres {
  const metres: Float64Array = new Float64Array(times.length);
  const pieces: number = times.length - 1;
  let differenceMm: number = 0;
  for (let piece: number = 0; piece < pieces; ++piece) {
    const span: number = times[piece + 1]! - times[piece]!;
    let moving: number = 0;
    let linear: boolean = true;
    let squared: number = 0;
    // The absolute terms bound the length of the piece and the size of its controls.
    let terms: number = 0;
    let along: AutoMovieVector3Tuple = [0, 0, 0];
    const first: AutoMovieVector3Tuple = [0, 0, 0];
    const second: AutoMovieVector3Tuple = [0, 0, 0];
    const third: AutoMovieVector3Tuple = [0, 0, 0];
    for (let c: number = 0; c < 3; ++c) {
      const at: number = 4 * (3 * piece + c);
      const d: number = coefficients[at + 1]!;
      const b: number = coefficients[at + 2]!;
      const a: number = coefficients[at + 3]!;
      if (a === 0 && b === 0 && d === 0) continue;
      ++moving;
      if (a !== 0 || b !== 0) linear = false;
      squared += d * d;
      const one: number = d * span;
      const two: number = b * span * span;
      const three: number = a * span * span * span;
      terms += Math.abs(one) + Math.abs(two) + Math.abs(three);
      along = [one, two, three];
      first[c] = (1000 * one) / 3;
      second[c] = (1000 * (2 * one + two)) / 3;
      third[c] = 1000 * (one + two + three);
    }
    if (moving === 0) {
      metres[piece + 1] = metres[piece]!;
      continue;
    }
    const roundingMm: number = ((OPERATIONS * Number.EPSILON) / 2) * 1000 * terms;

    let length: number;
    if (AutoMovieGeometryMath.overflowsBinary64(4000 * terms)) length = Infinity;
    else if (linear) length = span * Math.sqrt(squared);
    else if (moving === 1) length = travelAlong(along);
    else {
      const share: number = (1000 * tolerance - differenceMm) / (pieces - piece);
      const measured: IAutoMovieCurveLengthMeasurement64 =
        AutoMovieGeometryCurve.measureCubicCurveLength64(
          {
            type: "cubicBezier",
            name: "way",
            closed: false,
            unit: "mm",
            phaseUnit: "normalized",
            phaseIntervals: [1],
            spans: [[[0, 0, 0], first, second, third]],
          },
          Math.max(Number.MIN_VALUE, share - roundingMm),
        );
      length = measured.lengthMm / 1000;
      differenceMm += measured.differenceMm;
    }
    metres[piece + 1] = metres[piece]! + length;
    // No later knot can be nearer to the begin than one whose metres overflow.
    if (metres[piece + 1] === Infinity) {
      metres.fill(Infinity, piece + 1);
      return { metres, difference: Infinity };
    }
    // The running sum rounds once for each piece.
    differenceMm += roundingMm + (Number.EPSILON / 2) * 1000 * metres[piece + 1]!;
  }
  return { metres, difference: differenceMm / 1000 };
}

/** The metres of `one s + two s^2 + three s^3`, forth and back, for `s` from 0 to 1. */
function travelAlong([one, two, three]: Readonly<AutoMovieVector3Tuple>): number {
  const cuts: number[] = [0, 1];
  for (
    const root of AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(
      3 * three,
      2 * two,
      one,
    )
  )
    if (0 < root && root < 1) cuts.push(root);
  cuts.sort((a, b) => a - b);
  let length: number = 0;
  for (let i: number = 1; i < cuts.length; ++i) {
    const width: number = cuts[i]! - cuts[i - 1]!;
    const middle: number = cuts[i - 1]! + width / 2;
    const rate: number = (3 * three * middle + 2 * two) * middle + one;
    // The mean of a quadratic rate differs from its midpoint by rate'' * width^2 / 24.
    length += width * Math.abs(rate + (three * width * width) / 4);
  }
  return length;
}

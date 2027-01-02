import {
  AutoMovieGeometryCurve,
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveLengthMeasurement64,
  IAutoMovieStagedCurve,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { collinearPivot } from "../path-timing/collinearPivot";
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
 * A straight piece, a piece whose slopes keep one line between its reversals and a piece whose
 * squared speed is exactly a square have a closed form. Any other piece is one Bezier span, whose length Geometry integrates to a proven bound. Each such
 * piece may add an equal share of the tolerance that the pieces before it left.
 *
 * @param tolerance Metres by which the length may be off.
 * @param work Charged the numbers of the way before they are read, and each part that is integrated.
 */
export function measureWay(
  { times, coefficients }: IAutoMovieStagedCurve,
  tolerance: number,
  work?: IAutoMovieWorkObserver,
): IWayMetres {
  work?.debit("operations", coefficients.length);
  const metres: Float64Array = new Float64Array(times.length);
  const pieces: number = times.length - 1;
  let differenceMm: number = 0;
  for (let piece: number = 0; piece < pieces; ++piece) {
    const span: number = times[piece + 1]! - times[piece]!;
    let moving: number = 0;
    let linear: boolean = true;
    const ones: AutoMovieVector3Tuple = [0, 0, 0];
    const twos: AutoMovieVector3Tuple = [0, 0, 0];
    const threes: AutoMovieVector3Tuple = [0, 0, 0];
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
      const one: number = d * span;
      ones[c] = one;
      const two: number = b * span * span;
      const three: number = a * span * span * span;
      twos[c] = two;
      threes[c] = three;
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

    let length: number | null = null;
    let line: ReturnType<typeof collinearPivot>;
    let near: ReturnType<typeof nearLine>;
    let root: ReturnType<typeof rootOfSpeed>;
    if (AutoMovieGeometryMath.overflowsBinary64(4000 * terms)) length = Infinity;
    else if (linear) length = Math.hypot(ones[0], ones[1], ones[2]);
    else if (moving === 1) length = travelAlong(along);
    // Slopes on one line are one polynomial speed along it, summed between its reversals.
    else if ((line = collinearPivot([ones, twos, threes])) !== null)
      length =
        (AutoMovieGeometryMath.hypot(line.carrier[0]!, line.carrier[1]!, line.carrier[2]!) /
          Math.abs(line.carrier[line.axis]!)) *
        travelAlong([ones[line.axis]!, twos[line.axis]!, threes[line.axis]!]);
    // A speed whose square is exactly the square of a quadratic is that quadratic.
    else if ((root = rootOfSpeed(ones, twos, threes)) !== null)
      length = travelAlong([root[0], root[1] / 2, root[2] / 3]);
    // A line whose direction is collinear only within rounding is used only when its
    // residual bound and both rounding charges fit the remaining length budget.
    else if ((near = nearLine([ones, twos, threes])) !== null) {
      const candidate: number =
        (AutoMovieGeometryMath.hypot(near.carrier[0]!, near.carrier[1]!, near.carrier[2]!) /
          Math.abs(near.carrier[near.axis]!)) *
        travelAlong([ones[near.axis]!, twos[near.axis]!, threes[near.axis]!]);
      const sumRoundingMm: number = (Number.EPSILON / 2) * 1000 * (metres[piece]! + candidate);
      const share: number = (1000 * tolerance - differenceMm) / (pieces - piece);
      if (1000 * near.error + roundingMm + sumRoundingMm <= share) {
        length = candidate;
        differenceMm += 1000 * near.error;
      }
    }
    if (length === null) {
      const share: number = (1000 * tolerance - differenceMm) / (pieces - piece);
      // The piece cannot be longer than the sum of its terms; reserve the sum rounding too.
      const sumRoundingMm: number = (Number.EPSILON / 2) * 1000 * (metres[piece]! + terms);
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
          Math.max(Number.MIN_VALUE, share - roundingMm - sumRoundingMm),
          work,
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

/**
 * The vector, axis and derived length error of nearly parallel vectors.
 *
 * For a carrier `c` with axis `a`, each vector `v` leaves the carrier by `r(v) = v - (v_a/c_a) c`.
 * The speed residual is bounded by the residual of `ones`, twice that of `twos` and three times
 * that of `threes`; integrating over one unit gives the length error. Rounding of the products
 * is charged separately at the scale of the vectors.
 */
function nearLine(
  vectors: readonly (readonly number[])[],
): { readonly carrier: readonly number[]; readonly axis: number; readonly error: number } | null {
  let carrier: readonly number[] | undefined;
  let axis: number = 0;
  let largest: number = 0;
  for (const vector of vectors)
    for (let c: number = 0; c < vector.length; ++c)
      if (Math.abs(vector[c]!) > largest) {
        largest = Math.abs(vector[c]!);
        carrier = vector;
        axis = c;
      }
  if (carrier === undefined || largest === 0) return null;
  const pivot: number = carrier[axis]!;
  let error: number = 0;
  let scale: number = 0;
  for (const [index, vector] of vectors.entries()) {
    const weight: number = index + 1;
    const residuals: number[] = [];
    for (let c: number = 0; c < vector.length; ++c) {
      const product: number = vector[c]! * pivot;
      const other: number = vector[axis]! * carrier[c]!;
      if (AutoMovieGeometryMath.overflowsBinary64(product) ||
        AutoMovieGeometryMath.overflowsBinary64(other)) return null;
      if (
        (vector[c] !== 0 && pivot !== 0 && product === 0) ||
        (vector[axis] !== 0 && carrier[c] !== 0 && other === 0)
      ) return null;
      if (tiny(product) || tiny(other) || tiny(pivot)) return null;
      const difference: number = product - other;
      if (AutoMovieGeometryMath.overflowsBinary64(difference) || tiny(difference)) return null;
      const residual: number = difference / Math.abs(pivot);
      if (AutoMovieGeometryMath.overflowsBinary64(residual)) return null;
      if ((difference !== 0 && residual === 0) || tiny(residual)) return null;
      residuals.push(residual);
      scale += (Math.abs(product) + Math.abs(other)) / Math.abs(pivot);
      if (AutoMovieGeometryMath.overflowsBinary64(scale)) return null;
    }
    error += weight * AutoMovieGeometryMath.norm(residuals);
    if (AutoMovieGeometryMath.overflowsBinary64(error)) return null;
  }
  return {
    carrier,
    axis,
    // Nonzero products, differences and residuals are normal, so each residual component rounds
    // its terms by at most `(eps/2)`: `3 (eps/2) (|product| + |other|) / |pivot|` per component.
    // The norm is no larger than their sum, and weights 1, 2 and 3 add at most `9 (eps/2) scale`
    // = 4.5 eps scale. The norm and the weighted sum add below 8 eps scale, so the total stays
    // below 16 eps scale; 64 eps leaves margin for the accumulation of the three weights.
    error: error + 64 * Number.EPSILON * scale,
  };
}

/** Smallest positive normal binary64 value, below which relative rounding is not bounded by eps/2. */
const LEAST_NORMAL: number = Number.MIN_VALUE / Number.EPSILON;

/** Whether a nonzero value is subnormal and outside the relative rounding proof. */
function tiny(value: number): boolean {
  return value !== 0 && Math.abs(value) < LEAST_NORMAL;
}

/**
 * The quadratic whose square is exactly the squared speed of `one s + two s^2 + three s^3`,
 * or `null`. Each of its five coefficients has to agree bit for bit, so a speed that is only
 * near a square is measured by quadrature.
 */
function rootOfSpeed(
  one: Readonly<AutoMovieVector3Tuple>,
  two: Readonly<AutoMovieVector3Tuple>,
  three: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> | null {
  const dot = (
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number | null => {
    let sum: number = 0;
    for (let c: number = 0; c < 3; ++c) {
      const product: number = a[c]! * b[c]!;
      if (AutoMovieGeometryMath.overflowsBinary64(product)) return null;
      if ((a[c] !== 0 && b[c] !== 0 && product === 0) || tiny(product)) return null;
      sum += product;
      if (AutoMovieGeometryMath.overflowsBinary64(sum) || tiny(sum)) return null;
    }
    return sum;
  };
  const d0 = dot(one, one);
  const d1 = dot(one, two);
  const d2 = dot(two, two);
  const d3 = dot(one, three);
  const d4 = dot(two, three);
  const d5 = dot(three, three);
  if (d0 === null || d1 === null || d2 === null || d3 === null || d4 === null || d5 === null)
    return null;
  const q0: number = d0;
  const q1: number = 4 * d1;
  const q2a: number = 4 * d2;
  const q2b: number = 6 * d3;
  const q3: number = 12 * d4;
  const q4: number = 9 * d5;
  if (
    AutoMovieGeometryMath.overflowsBinary64(q1) ||
    AutoMovieGeometryMath.overflowsBinary64(q2a) ||
    AutoMovieGeometryMath.overflowsBinary64(q2b) ||
    AutoMovieGeometryMath.overflowsBinary64(q3) ||
    AutoMovieGeometryMath.overflowsBinary64(q4) ||
    tiny(q1) || tiny(q2a) || tiny(q2b) || tiny(q3) || tiny(q4)
  ) return null;
  const q2: number = q2a + q2b;
  if (AutoMovieGeometryMath.overflowsBinary64(q2) || tiny(q2)) return null;
  const a: number = Math.sqrt(q0);
  const b: number = a > 0 ? q1 / (2 * a) : Math.sqrt(q2);
  const c: number = a > 0 ? (q2 - b * b) / (2 * a) : b > 0 ? q3 / (2 * b) : Math.sqrt(q4);
  if (
    AutoMovieGeometryMath.overflowsBinary64(b) ||
    AutoMovieGeometryMath.overflowsBinary64(c) ||
    tiny(b) || tiny(c)
  ) return null;
  return a * a === q0 && 2 * a * b === q1 && b * b + 2 * a * c === q2 &&
    2 * b * c === q3 && c * c === q4 && q4 < Infinity
    ? [a, b, c]
    : null;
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

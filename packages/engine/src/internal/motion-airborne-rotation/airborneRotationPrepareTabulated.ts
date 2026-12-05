import type { IAutoMovieVector3, IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { preparePhysicalInertiaFactor } from "../physical-inertia/preparePhysicalInertiaFactor";
import type { IAirborneOwnedInstant } from "../airborne-motion/IAirborneOwnedInstant";
import { tabulateAirborneShapeKnots } from "../airborne-motion/tabulateAirborneShapeKnots";
import type { IReduction as IAirborneShapeReductionReduction } from "../airborne-motion/airborne-shape-reduction/IReduction";
import { prepareAirborneShapeReduction } from "../airborne-motion/airborne-shape-reduction/prepareAirborneShapeReduction";
import type { IKnots as ITabulateAirborneShapeKnotsKnots } from "../airborne-motion/tabulate-airborne-shape-knots/IKnots";

import type { AutoMovieEngineMotionAirborneRotation } from "../../motion/AutoMovieEngineMotionAirborneRotation";
import { TABLE_KNOTS } from "./TABLE_KNOTS";
import { TABLE_WIDTH } from "./TABLE_WIDTH";
import type { IStencil } from "./IStencil";
import { prepareDerivativeWeights } from "./prepareDerivativeWeights";
import { prepareMeanMomentum } from "./prepareMeanMomentum";
import { preparePointMomentum } from "./preparePointMomentum";
import { symmetricTensor } from "./symmetricTensor";
import { prepareTableSegment } from "./prepareTableSegment";

/**
 * A shape history tabulated once on uniform knots and interpolated: the
 * composite inertia and the relative angular momentum of a flight's shape,
 * which depend on time alone and not on the flight's unknown momentum or
 * attitude, read from the shape at the knots only.
 */
export function airborneRotationPrepareTabulated(
  model: AutoMovieEngineMotionAirborneRotation.IMassModel,
  shape: AutoMovieEngineMotionAirborneRotation.IShape,
  span: AutoMovieEngineMotionAirborneRotation.ITabulatedSpan,
  uniformCentre: ((index: number, centre: IAutoMovieVector3) => void) | undefined,
): IAutoMovieIntegrateAirborneRotation.IHistory {
  const { start, end, step }: AutoMovieEngineMotionAirborneRotation.ITabulatedSpan = span;
  if (end <= start)
    throw new Error("A tabulated shape history needs an increasing span");
  if (step <= 0)
    throw new Error("A tabulated shape history needs a positive step");
  const reduction: IAirborneShapeReductionReduction =
    prepareAirborneShapeReduction(model);

  // The fewest equal intervals no longer than the step; the subtraction
  // keeps a span that is a whole number of steps, up to the rounding of the
  // division, at that number.
  const intervals: number = Math.max(
    1,
    Math.ceil((end - start) / step - 1e-9),
  );
  if (intervals >= TABLE_KNOTS)
    throw new Error("A tabulated shape history step needs too many knots");
  const turn: number = span.turn ?? Infinity;
  if (turn <= 0)
    throw new Error("A tabulated shape history needs a positive turn bound");

  const { times, knots }: ITabulateAirborneShapeKnotsKnots = tabulateAirborneShapeKnots(
    { start, end, intervals, turn },
    TABLE_KNOTS,
    (
      t: number,
      uniformIndex?: number,
    ): AutoMovieEngineKinematics.IPosedBody => {
      const posed: AutoMovieEngineKinematics.IPosedBody = reduction.pose(
        shape(t),
      );
      if (uniformCentre !== undefined && uniformIndex !== undefined)
        uniformCentre(uniformIndex, { ...posed.centre });
      return posed;
    },
  );
  const last: number = knots.length - 1;

  const values: Float64Array = new Float64Array(TABLE_WIDTH * knots.length);
  for (let k: number = 0; k <= last; ++k) {
    const matrix: number[][] = reduction.tensor(knots[k]!);
    reduction.admit(matrix);
    const row: number = TABLE_WIDTH * k;
    values[row] = matrix[0]![0]!;
    values[row + 1] = matrix[1]![1]!;
    values[row + 2] = matrix[2]![2]!;
    values[row + 3] = (matrix[0]![1]! + matrix[1]![0]!) / 2;
    values[row + 4] = (matrix[0]![2]! + matrix[2]![0]!) / 2;
    values[row + 5] = (matrix[1]![2]! + matrix[2]![1]!) / 2;
  }

  // A knot's relative momentum. With four intervals or more, its point value
  // from the knots about it to fourth order (`preparePointMomentum`): the
  // interval readings are the chords of each part's path (a part turning
  // through an angle over the step reads its orbital momentum short by the
  // angle squared over six, a thigh tucking at 1/120 s by several percent),
  // and a knot's mean of two of them is second order too. With fewer
  // intervals, the second-order readings of the intervals.
  const stencils: IStencil[] =
    last < 4 ? [] : times.map(prepareDerivativeWeights(times));
  const momentumAt: (k: number) => IAutoMovieVector3 =
    last < 4
      ? prepareMeanMomentum(
          times
            .slice(1)
            .map(
              (time: number, k: number): IAutoMovieVector3 =>
                reduction.between(knots[k]!, knots[k + 1]!, time - times[k]!)
                  .angular,
            ),
          last,
        )
      : preparePointMomentum(knots, stencils);
  for (let k: number = 0; k <= last; ++k) {
    const momentum: IAutoMovieVector3 = momentumAt(k);
    const row: number = TABLE_WIDTH * k + 6;
    values[row] = momentum.x;
    values[row + 1] = momentum.y;
    values[row + 2] = momentum.z;
  }

  // Slopes per second: with five knots or more, the fourth-order derivative
  // over the five knots about each (`prepareDerivativeWeights`), so the
  // Hermite interpolant keeps the knots' fourth order; with fewer, the
  // second-order central and three-point one-sided differences of the uniform
  // knots, and the chord with a single interval.
  const slopes: Float64Array = new Float64Array(values.length);
  for (let k: number = 0; k <= last; ++k) {
    const stencil: IStencil | undefined = stencils[k];
    const row: number = TABLE_WIDTH * k;
    for (let i: number = row; i < row + TABLE_WIDTH; ++i) {
      if (stencil !== undefined) {
        let sum: number = 0;
        for (let j: number = 0; j < stencil.weights.length; ++j)
          sum +=
            stencil.weights[j]! *
            values[i + TABLE_WIDTH * (stencil.start + j - k)]!;
        slopes[i] = sum;
        continue;
      }
      const h: number = times[1]! - times[0]!;
      const here: number = values[i]!;
      const before: number = values[i - TABLE_WIDTH]!;
      const after: number = values[i + TABLE_WIDTH]!;
      slopes[i] =
        last === 1
          ? k === 0
            ? (after - here) / h
            : (here - before) / h
          : k === 0
            ? (-3 * here + 4 * after - values[i + 2 * TABLE_WIDTH]!) / (2 * h)
            : k === last
              ? (3 * here - 4 * before + values[i - 2 * TABLE_WIDTH]!) /
                (2 * h)
              : (after - before) / (2 * h);
    }
  }
  // Hermite's interior Bézier controls are the endpoint values displaced by
  // one third of the interval times the signed endpoint derivative.
  for (let k: number = 0; k <= last; ++k) {
    const row: number = TABLE_WIDTH * k;
    const before: number = k === 0 ? 0 : (times[k - 1]! - times[k]!) / 3;
    const after: number = k === last ? 0 : (times[k + 1]! - times[k]!) / 3;
    if (
      (k > 0 &&
        preparePhysicalInertiaFactor(
          symmetricTensor(
            (i: number): number =>
              values[row + i]! + before * slopes[row + i]!,
          ),
        ) === null) ||
      (k < last &&
        preparePhysicalInertiaFactor(
          symmetricTensor(
            (i: number): number => values[row + i]! + after * slopes[row + i]!,
          ),
        ) === null)
    )
      slopes.fill(0, row, row + 6);
  }
  const segments: ((t: number) => IAirborneOwnedInstant)[] = [];
  for (let k: number = 0; k < last; ++k)
    segments.push(prepareTableSegment(times, values, slopes, k));
  const segmentOf: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      (index: number): number => times[index]!,
      "next",
    );
  return Object.assign(
    (t: number): IAirborneOwnedInstant => {
      const held: number = Math.min(end, Math.max(start, t));
      return segments[segmentOf(held)]!(held);
    },
    { native: true as const },
  );
}

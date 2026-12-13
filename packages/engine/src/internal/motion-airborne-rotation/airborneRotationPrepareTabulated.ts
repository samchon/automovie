import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import type { AutoMovieEngineMotionAirborneRotation } from "../../motion/AutoMovieEngineMotionAirborneRotation";
import type { IAirborneOwnedInstant } from "../airborne-motion/IAirborneOwnedInstant";
import type { IReduction as IAirborneShapeReductionReduction } from "../airborne-motion/airborne-shape-reduction/IReduction";
import { prepareAirborneShapeReduction } from "../airborne-motion/airborne-shape-reduction/prepareAirborneShapeReduction";
import { declareConstantAirborneFactor } from "../airborne-motion/constant-airborne-factor/declareConstantAirborneFactor";
import type { IKnots as ITabulateAirborneShapeKnotsKnots } from "../airborne-motion/tabulate-airborne-shape-knots/IKnots";
import { prepareAirborneOwnedInstant } from "../airborne-motion/prepareAirborneOwnedInstant";
import { tabulateAirborneShapeKnots } from "../airborne-motion/tabulateAirborneShapeKnots";
import type { IPosedBody } from "../body-momentum/IPosedBody";
import { preparePhysicalInertiaFactor } from "../physical-inertia/preparePhysicalInertiaFactor";
import type { IStencil } from "./IStencil";
import { TABLE_KNOTS } from "./TABLE_KNOTS";
import { TABLE_WIDTH } from "./TABLE_WIDTH";
import { prepareDerivativeWeights } from "./prepareDerivativeWeights";
import { prepareMeanMomentum } from "./prepareMeanMomentum";
import { preparePointMomentum } from "./preparePointMomentum";
import { prepareTableSegment } from "./prepareTableSegment";
import { symmetricTensor } from "./symmetricTensor";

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
  const { start, end, step, hold }: AutoMovieEngineMotionAirborneRotation.ITabulatedSpan = span;
  if (end <= start)
    throw new Error("A tabulated shape history needs an increasing span");
  if (step <= 0)
    throw new Error("A tabulated shape history needs a positive step");
  const reduction: IAirborneShapeReductionReduction =
    prepareAirborneShapeReduction(model);

  // The fewest equal intervals no longer than the step; the subtraction
  // keeps a span that is a whole number of steps, up to the rounding of the
  // division, at that number.
  const intervals: number = Math.max(1, Math.ceil((end - start) / step - 1e-9));
  if (intervals >= TABLE_KNOTS)
    throw new Error("A tabulated shape history step needs too many knots");
  const turn: number = span.turn ?? Infinity;
  if (turn <= 0)
    throw new Error("A tabulated shape history needs a positive turn bound");

  // When a declared hold covers the entire flight span, pose and factor the
  // constant inertia once so commuting flights take the direct invariant arc.
  if (hold !== undefined && hold.start <= start && hold.end >= end) {
    const posed: IPosedBody = reduction.pose(shape(start));
    if (uniformCentre !== undefined) {
      for (let k: number = 0; k <= intervals; ++k)
        uniformCentre(k, { ...posed.centre });
    }
    const raw: number[][] = reduction.tensor(posed);
    reduction.admit(raw);
    const matrix: number[][] = symmetricTensor((i: number): number =>
      i === 0
        ? raw[0]![0]!
        : i === 1
          ? raw[1]![1]!
          : i === 2
            ? raw[2]![2]!
            : i === 3
              ? (raw[0]![1]! + raw[1]![0]!) / 2
              : i === 4
                ? (raw[0]![2]! + raw[2]![0]!) / 2
                : (raw[1]![2]! + raw[2]![1]!) / 2,
    );
    const factor: ReturnType<typeof preparePhysicalInertiaFactor> =
      preparePhysicalInertiaFactor(matrix);
    return declareConstantAirborneFactor(
      (): IAirborneOwnedInstant =>
        prepareAirborneOwnedInstant(matrix, { x: 0, y: 0, z: 0 }, factor),
      factor,
      { start, end },
    );
  }

  let held: IPosedBody | undefined;
  const { times, knots }: ITabulateAirborneShapeKnotsKnots = tabulateAirborneShapeKnots(
    { start, end, intervals, turn },
    TABLE_KNOTS,
    (
      t: number,
      uniformIndex?: number,
    ): IPosedBody => {
      const posed: IPosedBody =
        hold !== undefined && t >= hold.start && t <= hold.end
          ? (held ??= reduction.pose(shape(t)))
          : reduction.pose(shape(t));
      if (uniformCentre !== undefined && uniformIndex !== undefined)
        uniformCentre(uniformIndex, { ...posed.centre });
      return posed;
    },
  );
  // Two nested five-point stencils read at most four neighbours on
  // either side. Keep the four transition knots and the two neighbours
  // their final slope reads. The middle is a single constant segment.
  const timeAt: (index: number) => number = (index: number): number => times[index]!;
  const firstHeld: number = held === undefined || hold === undefined
    ? Infinity
    : AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(times.length, timeAt)(hold.start);
  let lastHeld: number = held === undefined || hold === undefined
    ? -Infinity
    : AutoMovieEngineKeyframeSearch.prepareFirstAfter(times.length, timeAt)(hold.end) - 1;
  const radius: number = 2;
  const retained: number = 3 * radius;
  const removed: number = lastHeld - firstHeld + 1 - 2 * retained;
  if (removed > 0) {
    times.splice(firstHeld + retained, removed);
    knots.splice(firstHeld + retained, removed);
    lastHeld -= removed;
  }
  const flatStart: number = firstHeld + 2 * radius;
  const flatEnd: number = lastHeld - 2 * radius;
  const last: number = knots.length - 1;

  const values: Float64Array = new Float64Array(TABLE_WIDTH * knots.length);
  for (let k: number = 0; k <= last; ++k) {
    const row: number = TABLE_WIDTH * k;
    if (k > firstHeld && k <= lastHeld) {
      const source: number = TABLE_WIDTH * firstHeld;
      values.copyWithin(row, source, source + 6);
      continue;
    }
    const matrix: number[][] = reduction.tensor(knots[k]!);
    reduction.admit(matrix);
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
    // A stencil wholly within the hold measures zero relative motion.
    if (k >= firstHeld + radius && k <= lastHeld - radius) continue;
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
    if (k >= flatStart && k <= flatEnd) continue;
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
    if (k >= flatStart && k <= flatEnd) continue;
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
  let fixed: (() => IAirborneOwnedInstant) | undefined;
  if (flatStart < flatEnd) {
    const matrix: number[][] = symmetricTensor(
      (i: number): number => values[TABLE_WIDTH * firstHeld + i]!,
    );
    const factor: ReturnType<typeof preparePhysicalInertiaFactor> =
      preparePhysicalInertiaFactor(matrix);
    fixed = (): IAirborneOwnedInstant =>
      prepareAirborneOwnedInstant(matrix, { x: 0, y: 0, z: 0 }, factor);
  }
  for (let k: number = 0; k < last; ++k)
    segments.push(
      fixed !== undefined && k >= flatStart && k < flatEnd
        ? fixed
        : prepareTableSegment(times, values, slopes, k),
    );
  const segmentOf: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      timeAt,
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

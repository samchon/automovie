import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { changesDuring } from "./changesDuring";
import { listMovementKnots } from "./listMovementKnots";
import { placeRelationSide } from "./placeRelationSide";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { refuseMass } from "./refuseMass";

/**
 * Follow a frame that turns by cubics through its places and velocities.
 *
 * Each stretch between two knots of the curves above it is adaptively fitted by Hermite cubics
 * derived strictly from the motion and declared staging tolerances: linear or cubic motions stay a
 * single piece, while curved segments subdivide until interior value, rate and unit-norm checks
 * hold within `tolerance.distance` and `tolerance.angle` (stopping at `tolerance.time` or
 * `MAX_DEPTH` halvings).
 *
 * The attitude is `q(t) q(from)*`, and the place is what that turn about the origin of the
 * world leaves over. So a corner at `x` goes to `attitude * x + place`.
 *
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 3.4]: cubic Hermite interpolation error bound governing adaptive bisection.
 * @param turns Whether the contact turns with the frame, or only shifts with its origin.
 */
export function fitContactWay(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  { body, bodies, frame }: IRelationSide,
  turns: boolean = true,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> {
  const { staging, pieces } = source;
  const { tolerance } = staging.staging;
  const distTol: number = 0.1 * tolerance.distance;
  const angleTol: number = 0.05 * AutoMovieGeometryMath.radians(tolerance.angle);
  // First-order unit-quaternion norm-squared drift `|q|^2 - 1 ≈ 2(|q| - 1)` scaled to `angleTol`.
  const normSqTol: number = Math.max(64 * Number.EPSILON, 2 * angleTol);
  const minSpan: number = Math.max(0, tolerance.time);

  const read = (
    stretch: IAutoMovieMotionInterval,
    at: number,
  ): IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> =>
    placeRelationSide(
      producer,
      source,
      frame,
      prepareBodyPlacing(producer, staging, pieces, stretch, at, true).now,
      at,
    );

  const from: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = read(
    interval,
    second,
  );
  if (!from.success) return from;
  const { position: origin, rotation }: IAutoMovieRigidTransform = from.value.at;
  const back: IAutoMovieQuaternion = Q.inverse(rotation);

  type ISample = {
    readonly vals: readonly number[];
    readonly rates: readonly number[];
  };

  const sampleAt = (
    stretch: IAutoMovieMotionInterval,
    at: number,
  ): IAutoMovieStagingResult<ISample> => {
    const placed: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = read(
      stretch,
      at,
    );
    if (!placed.success) return placed;
    if (!placed.value.velocity)
      return refuseMass(producer, "missing", null, "The velocity of what bears", `What bears the bodies${body < 0 ? "" : ` on ${staging.bodies[body]!.id}`} has no velocity at ${at} s.`, "Give the movement of every body that places it.");
    const { at: { position, rotation: turned }, velocity: { linear, angular } } = placed.value;
    const turn: IAutoMovieQuaternion = turns
      ? Q.multiply(turned, back)
      : Q.identity();
    const speed: Vector = turns
      ? V.scale(angular, 1 / Rotation.RAD2DEG)
      : { x: 0, y: 0, z: 0 };
    const change: IAutoMovieQuaternion = Q.multiply(
      { x: speed.x / 2, y: speed.y / 2, z: speed.z / 2, w: 0 },
      turn,
    );
    const arm: Vector = Q.rotateVector(turn, origin);
    const place: Vector = V.subtract(position, arm);
    const pace: Vector = V.subtract(linear, V.cross(speed, arm));
    return {
      success: true,
      value: {
        vals: [place.x, place.y, place.z, turn.x, turn.y, turn.z, turn.w],
        rates: [pace.x, pace.y, pace.z, change.x, change.y, change.z, change.w],
      },
    };
  };

  const alignTo = (ref: readonly number[], sample: ISample): ISample => {
    if (!turns) return sample;
    const dot: number =
      ref[3]! * sample.vals[3]! +
      ref[4]! * sample.vals[4]! +
      ref[5]! * sample.vals[5]! +
      ref[6]! * sample.vals[6]!;
    if (dot >= 0) return sample;
    return {
      vals: [
        sample.vals[0]!,
        sample.vals[1]!,
        sample.vals[2]!,
        -sample.vals[3]!,
        -sample.vals[4]!,
        -sample.vals[5]!,
        -sample.vals[6]!,
      ],
      rates: [
        sample.rates[0]!,
        sample.rates[1]!,
        sample.rates[2]!,
        -sample.rates[3]!,
        -sample.rates[4]!,
        -sample.rates[5]!,
        -sample.rates[6]!,
      ],
    };
  };

  const fitsSample = (
    piece: Float64Array,
    span: number,
    dt: number,
    sample: ISample,
  ): boolean => {
    const dt2: number = dt * dt;
    const dt3: number = dt2 * dt;
    let posErrSq: number = 0;
    let velErrSq: number = 0;
    for (let row: number = 0; row < 3; ++row) {
      const o: number = 4 * row;
      const c0: number = piece[o]!;
      const c1: number = piece[o + 1]!;
      const c2: number = piece[o + 2]!;
      const c3: number = piece[o + 3]!;
      const dp: number = c0 + c1 * dt + c2 * dt2 + c3 * dt3 - sample.vals[row]!;
      const dv: number = c1 + 2 * c2 * dt + 3 * c3 * dt2 - sample.rates[row]!;
      posErrSq += dp * dp;
      velErrSq += dv * dv;
    }
    if (posErrSq > distTol * distTol || span * span * velErrSq > distTol * distTol)
      return false;
    if (!turns) return true;
    let q0: number = 0;
    let q1: number = 0;
    let q2: number = 0;
    let q3: number = 0;
    let dq0: number = 0;
    let dq1: number = 0;
    let dq2: number = 0;
    let dq3: number = 0;
    for (let row: number = 3; row < 7; ++row) {
      const o: number = 4 * row;
      const c0: number = piece[o]!;
      const c1: number = piece[o + 1]!;
      const c2: number = piece[o + 2]!;
      const c3: number = piece[o + 3]!;
      const v: number = c0 + c1 * dt + c2 * dt2 + c3 * dt3;
      const dv: number = c1 + 2 * c2 * dt + 3 * c3 * dt2;
      if (row === 3) {
        q0 = v;
        dq0 = dv;
      } else if (row === 4) {
        q1 = v;
        dq1 = dv;
      } else if (row === 5) {
        q2 = v;
        dq2 = dv;
      } else {
        q3 = v;
        dq3 = dv;
      }
    }
    const normSq: number = q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3;
    if (Math.abs(normSq - 1) > normSqTol) return false;
    const dot: number =
      q0 * sample.vals[3]! +
      q1 * sample.vals[4]! +
      q2 * sample.vals[5]! +
      q3 * sample.vals[6]!;
    const sign: number = dot < 0 ? -1 : 1;
    const qErrSq: number =
      (q0 - sign * sample.vals[3]!) ** 2 +
      (q1 - sign * sample.vals[4]!) ** 2 +
      (q2 - sign * sample.vals[5]!) ** 2 +
      (q3 - sign * sample.vals[6]!) ** 2;
    const dqErrSq: number =
      (dq0 - sign * sample.rates[3]!) ** 2 +
      (dq1 - sign * sample.rates[4]!) ** 2 +
      (dq2 - sign * sample.rates[5]!) ** 2 +
      (dq3 - sign * sample.rates[6]!) ** 2;
    return qErrSq <= angleTol * angleTol && span * span * dqErrSq <= angleTol * angleTol;
  };

  const times: number[] = [interval.start];
  const rows: number[] = [];
  let lastVals: readonly number[] = [0, 0, 0, 0, 0, 0, 1];
  const knots: readonly number[] = listMovementKnots(
    staging,
    pieces,
    Int32Array.from(bodies),
    [],
    interval,
  );

  for (const [index, end] of knots.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: knots[index]!, end };
    const startRead: IAutoMovieStagingResult<ISample> = sampleAt(stretch, stretch.start);
    if (!startRead.success) return startRead;
    const endRead: IAutoMovieStagingResult<ISample> = sampleAt(stretch, end);
    if (!endRead.success) return endRead;

    const emit = (
      t0: number,
      s0: ISample,
      t1: number,
      rawS1: ISample,
      depth: number,
    ): IAutoMovieStagingResult<ISample> => {
      const s1: ISample = alignTo(s0.vals, rawS1);
      const span: number = t1 - t0;
      const piece: Float64Array = new Float64Array(4 * WIDTH);
      for (let row: number = 0; row < WIDTH; ++row)
        Cubic.writeCubicPiece(
          piece,
          4 * row,
          span,
          s0.vals[row]!,
          s0.rates[row]!,
          s1.vals[row]!,
          s1.rates[row]!,
        );
      const mid: number = t0 + span / 2;
      const canHalve: boolean = mid > t0 && mid < t1;
      if (!canHalve || span <= minSpan || depth >= MAX_DEPTH) {
        times.push(t1);
        rows.push(...piece);
        return { success: true, value: s1 };
      }
      const midRead: IAutoMovieStagingResult<ISample> = sampleAt(stretch, mid);
      if (!midRead.success) return midRead;
      let fits: boolean = fitsSample(piece, span, mid - t0, midRead.value);
      if (fits && (depth === 0 || span > 2 * minSpan)) {
        const q1Read: IAutoMovieStagingResult<ISample> = sampleAt(stretch, t0 + 0.25 * span);
        if (!q1Read.success) return q1Read;
        fits = fitsSample(piece, span, 0.25 * span, q1Read.value);
        if (fits) {
          const q3Read: IAutoMovieStagingResult<ISample> = sampleAt(stretch, t0 + 0.75 * span);
          if (!q3Read.success) return q3Read;
          fits = fitsSample(piece, span, 0.75 * span, q3Read.value);
        }
      }
      if (fits) {
        times.push(t1);
        rows.push(...piece);
        return { success: true, value: s1 };
      }
      const left: IAutoMovieStagingResult<ISample> = emit(t0, s0, mid, midRead.value, depth + 1);
      if (!left.success) return left;
      return emit(mid, left.value, t1, rawS1, depth + 1);
    };

    const done: IAutoMovieStagingResult<ISample> = emit(
      stretch.start,
      alignTo(lastVals, startRead.value),
      end,
      endRead.value,
      0,
    );
    if (!done.success) return done;
    lastVals = done.value.vals;
  }

  const seconds: Float64Array = Float64Array.from(times);
  const take = (
    kind: "place" | "attitude",
    width: 3 | 4,
    first: number,
  ): IAutoMovieStagedCurve => ({
    kind,
    width,
    times: seconds,
    coefficients: Float64Array.from(
      rows.filter((_, index) => {
        const row: number = Math.floor(index / 4) % WIDTH;
        return row >= first && row < first + width;
      }),
    ),
  });
  const attitude: IAutoMovieStagedCurve = take("attitude", 4, 3);
  const place: IAutoMovieStagedCurve = take("place", 3, 0);
  if (!turns && !changesDuring(place, interval))
    return { success: true, value: null };
  return {
    success: true,
    value: {
      body,
      interval,
      holder: -1,
      coordinates: [],
      still: new Float64Array(),
      place,
      attitude: turns && changesDuring(attitude, interval) ? attitude : null,
    },
  };
}

/** Three numbers of the place and four of the attitude, against the second at which a contact was read. */
const WIDTH: number = 7;

/** Maximum adaptive bisection depth (2^16 sub-intervals per knot span, matching `fitCurve` and `fitTurning`). */
const MAX_DEPTH: number = 16;

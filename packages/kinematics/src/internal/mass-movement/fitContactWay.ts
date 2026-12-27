import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations as Cubic,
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
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { changesDuring } from "./changesDuring";
import { listMovementKnots } from "./listMovementKnots";
import { listMovingPieces } from "./listMovingPieces";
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
 * `MAX_DEPTH` halvings, where a remainder above the stated tolerance is told once).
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
  { body, bodies, frame, link }: IRelationSide,
  turns: boolean = true,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces | null> {
  const { staging, pieces } = source;
  const { tolerance } = staging.staging;
  const distTol: number = 0.1 * tolerance.distance;
  const angleTol: number = 0.05 *
    AutoMovieGeometryMath.radians(tolerance.angle);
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

  const alignTo = (ref: ArrayLike<number>, sample: ISample): ISample => {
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

  /** How far a piece lies from a sample, the rates over the whole length of the piece. */
  const measure = (
    piece: Float64Array,
    span: number,
    dt: number,
    raw: ISample,
  ): IMiss => {
    const value: Float64Array = new Float64Array(WIDTH);
    const rate: Float64Array = new Float64Array(WIDTH);
    for (let row: number = 0; row < WIDTH; ++row) {
      const o: number = 4 * row;
      const c1: number = piece[o + 1]!;
      const c2: number = piece[o + 2]!;
      const c3: number = piece[o + 3]!;
      value[row] = piece[o]! + dt * (c1 + dt * (c2 + dt * c3));
      rate[row] = c1 + dt * (2 * c2 + dt * 3 * c3);
    }
    const sample: ISample = alignTo(value, raw);
    const far = (
      from: Float64Array,
      to: readonly number[],
      first: number,
      last: number,
    ): number => {
      let sum: number = 0;
      for (let row: number = first; row < last; ++row) {
        const missed: number = from[row]! - to[row]!;
        sum += missed * missed;
      }
      return Math.sqrt(sum);
    };
    let normSq: number = 0;
    for (let row: number = 3; row < WIDTH; ++row)
      normSq += value[row]! * value[row]!;
    return {
      place: far(value, sample.vals, 0, 3),
      pace: span * far(rate, sample.rates, 0, 3),
      turn: far(value, sample.vals, 3, WIDTH),
      change: span * far(rate, sample.rates, 3, WIDTH),
      unit: Math.abs(normSq - 1) <= normSqTol,
    };
  };
  const fits = ({ place, pace, turn, change, unit }: IMiss): boolean =>
    place <= distTol &&
    pace <= distTol &&
    (!turns || (unit && turn <= angleTol && change <= angleTol));
  /** Whether what the middle tells of the whole piece leaves three parts of four to what it does not. */
  const settles = ({ place, pace, turn, change }: IMiss): boolean => {
    const below = (value: number, rate: number, most: number): boolean =>
      value + SKEW * rate <= SEEN * most && STEEP * value + rate <= SEEN * most;
    return (
      below(place, pace, distTol) && (!turns || below(turn, change, angleTol))
    );
  };

  const times: number[] = [interval.start];
  const rows: number[] = [];
  const undecided: StagedFinding[] = [];
  let lastVals: readonly number[] = [0, 0, 0, 0, 0, 0, 1];
  const knots: readonly number[] = listMovementKnots(
    staging,
    pieces,
    Int32Array.from(bodies),
    [],
    interval,
  );

  // The frame may come back to its starting place and velocity at every
  // look. Keep the unwrapped angles of joints above it and of its holders.
  const joints: { interval: IAutoMovieMotionInterval; curve: IAutoMovieStagedCurve }[] = [];
  for (const own of listMovingPieces(
    staging,
    pieces,
    Int32Array.from(bodies),
  )) {
    const rig = staging.bodies[own.body]!.rig;
    const above: Set<number> = new Set();
    if (own.body === body)
      for (let i = link; i >= 0; i = rig.links[i]!.parent) above.add(i);
    for (const [i, curve] of own.coordinates.entries()) {
      if (!curve) continue;
      const axis = rig.coordinates[i]!;
      if (
        axis.motion === "slide" ||
        axis.motion === "channel" ||
        (above.size &&
        !above.has(axis.link))
      )
        continue;
      joints.push({ interval: own.interval, curve });
    }
  }
  joints.sort((a, b) => a.interval.start - b.interval.start);
  const active = new Set<(typeof joints)[number]>();
  let next: number = 0;
  for (const [index, end] of knots.slice(1).entries()) {
    const stretch: IAutoMovieMotionInterval = { start: knots[index]!, end };
    while (next < joints.length && joints[next]!.interval.start < end)
      active.add(joints[next++]!);
    let speed: number = 0;
    for (const joint of active) {
      if (joint.interval.end <= stretch.start) active.delete(joint);
      else speed += jointSpeed(joint.curve, stretch);
    }
    const startRead: IAutoMovieStagingResult<ISample> = sampleAt(
      stretch,
      stretch.start,
    );
    if (!startRead.success) return startRead;
    const endRead: IAutoMovieStagingResult<ISample> = sampleAt(stretch, end);
    if (!endRead.success) return endRead;

    const emit = (
      t0: number,
      s0: ISample,
      t1: number,
      rawS1: ISample,
      depth: number,
      half: ISample | null,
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
      const keep = (): IAutoMovieStagingResult<ISample> => {
        times.push(t1);
        rows.push(...piece);
        return { success: true, value: s1 };
      };
      // No joint combination may sweep more than a quarter turn between
      // samples before the midpoint test can declare the frame settled.
      const resolved: boolean = speed * span <= 180;
      const canSplit: boolean = mid > t0 && mid < t1;
      const midRead: IAutoMovieStagingResult<ISample> = !canSplit
        ? { success: true, value: mid === t0 ? s0 : s1 }
        : half
          ? { success: true, value: half }
          : sampleAt(stretch, mid);
      if (!midRead.success) return midRead;
      const miss: IMiss = measure(piece, span, mid - t0, midRead.value);
      if (!canSplit || span <= minSpan || depth >= MAX_DEPTH) {
        if (
          !undecided.length &&
          (!resolved || Math.max(miss.place, miss.pace) > tolerance.distance ||
            (turns &&
              (!miss.unit ||
              Math.max(miss.turn, miss.change) > AutoMovieGeometryMath.radians(tolerance.angle) / 2)))
        )
          undecided.push({
            ...refuseMass(
              producer,
              "undecided",
              mid,
              "A bearer of a contact that moves without a jump",
              `The movement of what bears the bodies${body < 0 ? "" : ` on ${staging.bodies[body]!.id}`} could not be followed near ${mid} s. The nearest curve counts.`,
              "Give the movement of what bears there more time.",
            ).errors[0]!,
            severity: "warning",
          });
        return keep();
      }
      // The quarters are the middles of the halves, so a split reads neither again.
      const quarters: (ISample | null)[] = [null, null];
      let isMet: boolean = resolved && fits(miss);
      if (isMet && !settles(miss) && (depth === 0 || span > 2 * minSpan))
        for (let quarter: number = 0; isMet && quarter < 2; ++quarter) {
          const share: number = 0.25 + 0.5 * quarter;
          const one: IAutoMovieStagingResult<ISample> = sampleAt(
            stretch,
            t0 + share * span,
          );
          if (!one.success) return one;
          quarters[quarter] = one.value;
          isMet = fits(measure(piece, span, share * span, one.value));
        }
      if (isMet) return keep();
      const left: IAutoMovieStagingResult<ISample> = emit(
        t0,
        s0,
        mid,
        midRead.value,
        depth + 1,
        quarters[0]!,
      );
      if (!left.success) return left;
      return emit(mid, left.value, t1, rawS1, depth + 1, quarters[1]!);
    };

    const done: IAutoMovieStagingResult<ISample> = emit(
      stretch.start,
      alignTo(lastVals, startRead.value),
      end,
      endRead.value,
      0,
      null,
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
  const beside = undecided.length === 0 ? {} : { warnings: undecided };
  if (!turns && !changesDuring(place, interval))
    return { success: true, value: null, ...beside };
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
    ...beside,
  };
}

/** Misses of a piece at one second, metres and parts of a unit quaternion. */
interface IMiss {
  readonly place: number;

  /** Miss of the velocity over the length of the piece. */
  readonly pace: number;
  readonly turn: number;

  /** Miss of the rate of the attitude over the length of the piece. */
  readonly change: number;

  /** Whether the attitude is as long as a turn. */
  readonly unit: boolean;
}

/**
 * Greatest miss of the value that a miss of the rate at the middle adds.
 *
 * The quintic through values and rates at both ends and the middle leaves the cubic by
 * `16 s^2 (1 - s)^2 (e + e' (s - 1/2))`, with the misses `e` of the value and `e'` of the rate over
 * the whole length. This is the greatest of `16 s^2 (1 - s)^2 (s - 1/2)`.
 */
const SKEW: number = 0.1432;

/** Greatest slope of `16 s^2 (1 - s)^2`, which is `16 / (3 sqrt 3)`. The slope of the other part is 1. */
const STEEP: number = 3.0793;

/** Share of a limit that the middle may use up before the quarters are looked at. */
const SEEN: number = 0.25;

/** Three numbers of the place and four of the attitude, against the second at which a contact was read. */
const WIDTH: number = 7;

/** Maximum adaptive bisection depth (2^16 sub-intervals per knot span, matching `fitCurve` and `fitTurning`). */
const MAX_DEPTH: number = 16;

/** Bound degrees per second by the three Bernstein coefficients of the quadratic rate. */
function jointSpeed(
  curve: IAutoMovieStagedCurve,
  stretch: IAutoMovieMotionInterval,
): number {
  const { times, coefficients, repeats } = curve;
  const { piece, seconds, outside } = Cubic.locateCurvePiece(
    times,
    stretch.start,
    "right",
    repeats?.count ?? 1,
  );
  if (outside) return 0;
  const offset: number = 4 * piece;
  const length: number = stretch.end - stretch.start;
  const first: number = Cubic.cubicRate(coefficients, offset, seconds);
  const control: number = first +
    length * (coefficients[offset +
    2]! +
    3 * seconds * coefficients[offset +
    3]!);
  const last: number = Cubic.cubicRate(coefficients, offset, seconds + length);
  return Math.max(Math.abs(first), Math.abs(control), Math.abs(last));
}

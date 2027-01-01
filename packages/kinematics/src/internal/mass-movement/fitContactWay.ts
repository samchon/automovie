import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { PROOF_LIMITS } from "../curve-writing/PROOF_LIMITS";
import { declaredBody } from "../least-work/declaredBody";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { addWarnings } from "../staged-answers/addWarnings";
import { boundAttitude } from "../staged-motion/boundAttitude";
import { checkAttitude } from "../staged-motion/checkAttitude";
import type { IContactMotion } from "./IContactMotion";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { changesDuring } from "./changesDuring";
import { listContactSpans } from "./listContactSpans";
import { placeRelationSide } from "./placeRelationSide";
import { prepareContactTransport } from "./prepareContactTransport";
import { preparePhasePlacing } from "./preparePhasePlacing";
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
 * The fitted coefficients supply the scheduling knots and a cubic representation.
 * Pressure and carry use the retained frame law even between accepted probes.
 *
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 3.4]: cubic Hermite interpolation error bound governing adaptive bisection.
 * @param turns Whether the contact turns with the frame, or only shifts with its origin.
 * @param radius Longest arm of a transported point about the displacement origin, metres.
 */
export function fitContactWay(
  producer: string,
  source: IMovementSource,
  interval: IAutoMovieMotionInterval,
  second: number,
  target: IRelationSide,
  turns: boolean = true,
  anchor?: AutoMovieCompilerSide,
  radius?: () => number,
): IAutoMovieStagingResult<IContactMotion | null> {
  const { staging, pieces } = source;
  const { body, frame } = target;
  const tolerance = source.tolerance ?? staging.staging.tolerance;
  const distTol: number = 0.1 * tolerance.distance;
  // The distance between aligned unit quaternions for a turn a is 2 sin(a / 4).
  const angle: number = AutoMovieGeometryMath.radians(Math.min(180, tolerance.angle));
  const angleTol: number = turns ? 2 * AutoMovieGeometryMath.sin(angle / 40) : 0;
  const reach: number = turns ? radius?.() ?? 0 : 0;
  // First-order unit-quaternion norm-squared drift `|q|^2 - 1 ≈ 2(|q| - 1)` scaled to `angleTol`.
  const normSqTol: number = Math.max(64 * Number.EPSILON, 2 * angleTol);
  const minSpan: number = Math.max(0, tolerance.time);

  // The anchor and each one-sided sample must select their own placement,
  // including both limits of a change of holder inside this phase.
  const placingAt = source.placingAt ?? preparePhasePlacing(producer, staging, pieces, true);
  const read = (
    stretch: IAutoMovieMotionInterval,
    at: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> =>
    placeRelationSide(
      producer,
      source,
      frame,
      placingAt(stretch, at, true, side).now,
      at,
      side ?? (at < stretch.end ? "right" : "left"),
    );

  const from: IAutoMovieStagingResult<AutoMovieKinematicsFrameReading.IPlaced> = read(
    interval,
    second,
    anchor,
  );
  if (!from.success) return from;
  const warnings: StagedFinding[] = [...(from.warnings ?? [])];
  const fromSide: AutoMovieCompilerSide = anchor ?? (second < interval.end ? "right" : "left");
  const { position: origin, rotation }: IAutoMovieRigidTransform = from.value.at;
  const originArm: number = turns ? AutoMovieGeometryVector3.length(origin) : 0;
  const back: IAutoMovieQuaternion | null = turns ? AutoMovieGeometryQuaternion.inverse(rotation) : null;

  type ISample = {
    readonly vals: readonly number[];
    readonly rates: readonly number[];
  };

  const sampleAt = (
    stretch: IAutoMovieMotionInterval,
    at: number,
  ): IAutoMovieStagingResult<ISample> => {
    const side: AutoMovieCompilerSide = at < stretch.end ? "right" : "left";
    const placed = Object.is(at, second) && side === fromSide ? from : read(stretch, at, side);
    if (!placed.success) return placed;
    if (placed !== from && placed.warnings) warnings.push(...placed.warnings);
    if (!placed.value.velocity)
      return refuseMass(producer, "missing", null, "The velocity of what bears", `What bears the bodies${body < 0 ? "" : ` on ${staging.bodies[body]!.id}`} has no velocity at ${at} s.`, "Give the movement of every body that places it.");
    const { at: { position, rotation: turned }, velocity: { linear, angular } } = placed.value;
    if (!back)
      return {
        success: true,
        value: {
          vals: [position.x - origin.x, position.y - origin.y, position.z - origin.z],
          rates: [linear.x, linear.y, linear.z],
        },
      };
    const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(turned, back);
    const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(angular, 1 / AutoMovieGeometryRotationOperations.RAD2DEG);
    const change: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      { x: speed.x / 2, y: speed.y / 2, z: speed.z / 2, w: 0 },
      turn,
    );
    const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, origin);
    const place: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(position, arm);
    const pace: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(linear, AutoMovieGeometryVector3.cross(speed, arm));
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

  // A split discards its parent polynomial. An accepted piece copies
  // its coefficients before the next fit. No sample retains this scratch.
  const width: number = turns ? WIDTH : 3;
  const candidate = new Float64Array(4 * width);
  const value = new Float64Array(width);
  const rate = new Float64Array(width);

  /** How far a piece lies from a sample, the rates over the whole length of the piece. */
  const measure = (
    piece: Float64Array,
    span: number,
    dt: number,
    raw: ISample,
  ): IMiss => {
    for (let row: number = 0; row < width; ++row) {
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
    const place: number = far(value, sample.vals, 0, 3);
    const pace: number = span * far(rate, sample.rates, 0, 3);
    if (!turns) return { place, pace, turn: 0, change: 0, unit: true };
    let normSq: number = 0;
    for (let row: number = 3; row < WIDTH; ++row)
      normSq += value[row]! * value[row]!;
    // The consumer normalizes the fitted quaternion. For unit p and q,
    // |p x p* - q x q*| <= 2 |x| |p - q| by the triangle inequality.
    if (normSq > 0 && normSq !== 1) {
      const inverse: number = 1 / Math.sqrt(normSq);
      let radial: number = 0;
      for (let row = 3; row < WIDTH; ++row) radial += value[row]! * rate[row]!;
      for (let row = 3; row < WIDTH; ++row) {
        rate[row] = (rate[row]! - value[row]! * (radial / normSq)) * inverse;
        value[row] = value[row]! * inverse;
      }
    }
    const turn: number = far(value, sample.vals, 3, WIDTH);
    return {
      place: place + 2 * reach * turn,
      pace,
      turn,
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
  const positions: number[] = [];
  const attitudes: number[] = [];
  const undecided: StagedFinding[] = [];
  let openPieces: number = 0;
  let lastVals: readonly number[] = [0, 0, 0, 0, 0, 0, 1];
  const spans = source.spansOf?.(target) ?? listContactSpans(staging, pieces, interval, target);
  for (const { stretch, speed, remainder } of spans) {
    const { end } = stretch;
    const startRead: IAutoMovieStagingResult<ISample> = sampleAt(
      stretch,
      stretch.start,
    );
    if (!startRead.success) return addWarnings<IAutoMovieResolvedPieces | null>(startRead, [{ warnings }]);
    const endRead: IAutoMovieStagingResult<ISample> = sampleAt(stretch, end);
    if (!endRead.success) return addWarnings<IAutoMovieResolvedPieces | null>(endRead, [{ warnings }]);

    const emit = (
      t0: number,
      s0: ISample,
      t1: number,
      rawS1: ISample,
      depth: number,
      half: ISample | null,
      proving: number = 0,
    ): IAutoMovieStagingResult<ISample> => {
      const s1: ISample = alignTo(s0.vals, rawS1);
      const span: number = t1 - t0;
      const piece = candidate;
      for (let row: number = 0; row < width; ++row)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          piece,
          4 * row,
          span,
          s0.vals[row]!,
          s0.rates[row]!,
          s1.vals[row]!,
          s1.rates[row]!,
        );
      const mid: number = t0 + span / 2;
      const keep = (uncertain: boolean): IAutoMovieStagingResult<ISample> => {
        if (uncertain && !undecided.length)
          undecided.push({
            ...refuseMass(
              producer,
              "undecided",
              mid,
              "A bearer of a contact that moves without a jump",
              `The movement of what bears the bodies${body < 0 ? "" : ` on ${staging.bodies[body]!.id}`} could not be fitted near ${mid} s. Pressure uses the original frame.`,
              "Give the movement of what bears there more time.",
            ).errors[0]!,
            severity: "warning",
          });
        times.push(t1);
        for (let column = 0; column < 12; ++column) positions.push(piece[column]!);
        if (turns)
          for (let column = 12; column < piece.length; ++column) attitudes.push(piece[column]!);
        return { success: true, value: s1 };
      };
      // On adjacent seconds, even finite endpoints can require a cubic
      // coefficient outside binary64. Keep a finite scheduling curve and
      // the original frame, without sending an infinity to the norm proof.
      const chord = (first: number): void => {
        let representable = span > 0;
        for (let row = first; row < width; ++row) {
          const slope = (s1.vals[row]! - s0.vals[row]!) / span;
          representable &&= Math.abs(slope) < Infinity;
          piece[4 * row + 1] = slope;
          piece[4 * row + 2] = 0;
          piece[4 * row + 3] = 0;
        }
        // All four quaternion components must use the same interpolation.
        if (!representable)
          for (let row = first; row < width; ++row) piece[4 * row + 1] = 0;
      };
      const inRange = (v: number): boolean => Math.abs(v) < Infinity;
      if (!piece.every(inRange)) {
        if (!s0.vals.every(inRange) || !s1.vals.every(inRange))
          return refuseMass(
            producer,
            "undecided",
            mid,
            "A representable displacement of the bearer",
            "The displacement from the contact anchor exceeds the range of a motion curve.",
            "Place the contact and the motion nearer the world origin.",
          );
        chord(0);
        return keep(true);
      }
      // No joint combination may sweep more than a quarter turn between
      // samples before the midpoint test can declare the frame settled.
      const resolved: boolean = speed * span <= 180;
      // The error bound and the sampled check use this same polynomial
      // until a child replaces it in the shared coefficient buffer.
      let isSafe: boolean | undefined;
      const safe = (): boolean => {
        isSafe ??= !turns || boundAttitude(piece, 12, span, checkAttitude.MIDDLE) === "safe";
        return isSafe;
      };
      // For each scalar projection the two repeated Hermite nodes give
      // |error| <= max |f''''| h^4 / 384, and Birkhoff & Priver (1967) give
      // h |rate error| <= sqrt(3) / 216 * max |f''''| h^4. Before using the
      // same quaternion lift at both ends, rule out a half turn over the interval.
      let ratesCached: ReturnType<NonNullable<typeof remainder>> | undefined;
      let ratesLoaded: boolean = false;
      const getRates = (): ReturnType<NonNullable<typeof remainder>> | undefined => {
        if (!ratesLoaded) {
          ratesLoaded = true;
          ratesCached = remainder?.(t0, t1);
        }
        return ratesCached;
      };
      let placeRounding: number | undefined;
      let turnRounding: number | undefined;
      const within = (
        distance: number,
        chord: number,
        factorScale: number = 1,
      ): boolean => {
        const rates = getRates();
        if (!rates || (turns && rates.turn[1]! * span >= Math.PI)) return false;
        const square = span * span;
        const factor = factorScale * square * square / 384;
        const turnError = turns ? rates.turn[4]! * factor : 0;
        // Normalizing can add at most the raw error again. The translation
        // also subtracts the rotated world origin of the anchor frame.
        const turn = turns ? 2 * (turnError + (turnRounding ??= rounding(3, 7))) : 0;
        return turn <= chord &&
          rates.place[4]! * factor + originArm * turnError + (placeRounding ??= rounding(0, 3)) +
            2 * reach * turn <= distance;
      };
      // Coefficients may round when the span is very short. The two end
      // values have Hermite weights at most one, and the derivatives have
      // weights at most h. Include roundoff of the Horner evaluations.
      function rounding(first: number, last: number): number {
        let error = 0;
        for (let row = first; row < last; ++row) {
          const offset = 4 * row;
          const a = piece[offset]!;
          const b = span * piece[offset + 1]!;
          const c = span * (span * piece[offset + 2]!);
          const d = span * (span * (span * piece[offset + 3]!));
          error += Math.abs(a - s0.vals[row]!) + Math.abs(b - span * s0.rates[row]!) +
            Math.abs(a + b + c + d - s1.vals[row]!) +
            Math.abs(b + 2 * c + 3 * d - span * s1.rates[row]!) +
            32 * Number.EPSILON * (Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(d));
        }
        return error;
      }
      // When the fourth-derivative bound certifies both value and rate errors
      // (and attitude safety) across the whole span, accept without interior reads.
      const canSplit: boolean = mid > t0 && mid < t1;
      if (canSplit && resolved && remainder && safe() && within(distTol, angleTol, RATE_SCALE))
        return keep(false);
      const midRead: IAutoMovieStagingResult<ISample> = !canSplit
        ? { success: true, value: mid === t0 ? s0 : s1 }
        : half
          ? { success: true, value: half }
          : sampleAt(stretch, mid);
      if (!midRead.success) return midRead;
      const miss: IMiss = measure(piece, span, mid - t0, midRead.value);
      if (!canSplit || span <= minSpan || depth >= MAX_DEPTH) {
        const usable: boolean = safe();
        // The chord between sign-aligned unit endpoints has squared length
        // at least 1/2. Keep it normalizable even when the fit is undecided.
        if (!usable) chord(3);
        const limit = turns ? 2 * AutoMovieGeometryMath.sin(angle / 4) : 0;
        return keep(!usable || !resolved || !within(tolerance.distance, limit) ||
          Math.max(miss.place, miss.pace) > tolerance.distance ||
          (turns && (!miss.unit || Math.max(miss.turn, miss.change) > limit)));
      }
      // Compute each quarter on its child's clock. On a late clock adding
      // a quarter of the parent span can round to a different second.
      const quarters: (ISample | null)[] = [null, null];
      let isMet: boolean = resolved && fits(miss);
      if (isMet && !settles(miss) && (depth === 0 || span > 2 * minSpan))
        for (let quarter: number = 0; isMet && quarter < 2; ++quarter) {
          const left: number = quarter === 0 ? t0 : mid;
          const right: number = quarter === 0 ? mid : t1;
          const at: number = left + (right - left) / 2;
          if (at === left || at === right) continue;
          const one: IAutoMovieStagingResult<ISample> = sampleAt(
            stretch,
            at,
          );
          if (!one.success) return one;
          quarters[quarter] = one.value;
          isMet = fits(measure(piece, span, at - t0, one.value));
        }
      let nextProving: number = 0;
      if (isMet && safe()) {
        if (!remainder || within(distTol, angleTol)) return keep(!remainder);
        if (proving >= PROOF_LIMITS.halvings || openPieces >= PROOF_LIMITS.unmet) {
          const off: number = t0 + OFF_GRID_SHARE * span;
          let offFits: boolean = true;
          if (off > t0 && off < t1) {
            const extra: IAutoMovieStagingResult<ISample> = sampleAt(stretch, off);
            if (!extra.success) return extra;
            offFits = fits(measure(piece, span, off - t0, extra.value));
          }
          if (offFits) {
            ++openPieces;
            return keep(true);
          }
        } else {
          nextProving = proving + 1;
        }
      }
      const left: IAutoMovieStagingResult<ISample> = emit(
        t0,
        s0,
        mid,
        midRead.value,
        depth + 1,
        quarters[0]!,
        nextProving,
      );
      if (!left.success) return left;
      return emit(mid, left.value, t1, rawS1, depth + 1, quarters[1]!, nextProving);
    };

    const done: IAutoMovieStagingResult<ISample> = emit(
      stretch.start,
      alignTo(lastVals, startRead.value),
      end,
      endRead.value,
      0,
      null,
    );
    if (!done.success) return addWarnings<IAutoMovieResolvedPieces | null>(done, [{ warnings }]);
    lastVals = done.value.vals;
  }

  const seconds: Float64Array = Float64Array.from(times);
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: seconds, coefficients: Float64Array.from(positions),
  };
  const attitude: IAutoMovieStagedCurve | null = turns
    ? { kind: "attitude", width: 4, times: seconds, coefficients: Float64Array.from(attitudes) }
    : null;
  // At a change of holder the anchor can belong to the other phase.
  // Even a constant rotation then changes the contact's orientation.
  const outside = (second === interval.start && fromSide === "left") ||
    (second === interval.end && fromSide === "right");
  if (undecided.length) warnings.push(...undecided);
  const beside = warnings.length === 0 ? {} : { warnings };
  // A sampled fit alone cannot certify a composed frame between its knots.
  // Keep the inputs as data. The local accelerator can be discarded on copy.
  const transport: IContactMotion.ITransport = {
    staging: source.declared?.() ?? { ...staging, bodies: staging.bodies.map(declaredBody) },
    schedule: source.schedule, pieces, phase: source.phase,
    tolerance, frame, from: from.value.at, turns,
  };
  Object.defineProperty(transport, "prepared", {
    value: prepareContactTransport(transport, interval, { ...source, placingAt }),
    enumerable: false,
  });
  return {
    success: true,
    value: {
      body,
      interval,
      transport,
      holder: -1,
      coordinates: [],
      still: new Float64Array(),
      place,
      attitude: attitude && (outside || changesDuring(attitude, interval)) ? attitude : null,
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

/** Ratio of Hermite cubic derivative error `(sqrt(3)/216)` to value error `(1/384)`. */
const RATE_SCALE: number = (16 * Math.sqrt(3)) / 9;

/** Check away from the quarters before stopping proof-only bisection. */
const OFF_GRID_SHARE: number = Math.SQRT2 / 4;

/** Maximum adaptive bisection depth (2^16 sub-intervals per knot span, matching `fitCurve` and `fitTurning`). */
const MAX_DEPTH: number = 16;


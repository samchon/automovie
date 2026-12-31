import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IFitProof } from "../least-work/IFitProof";
import { curveVariation } from "../least-work/curveVariation";
import { lengthOf } from "../least-work/lengthOf";
import type { IPasses } from "../leg-solving/IPasses";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IFittedBefore } from "./IFittedBefore";
import { PROOF_LIMITS } from "./PROOF_LIMITS";
import { boundGap } from "./boundGap";
import { chordRest } from "./chordRest";
import { cubicAcceleration } from "./cubicAcceleration";
import { cubicRest } from "./cubicRest";
import { speedRest } from "./speedRest";
import { writeMotionPiece } from "./writeMotionPiece";

/** Some numbers at one second. */
interface INumbers {
  readonly values: Float64Array;

  /** Their change per second. */
  readonly rates: Float64Array;
}

/** Halvings of one piece after which a movement counts as none that a curve can follow. */
const HALVINGS: number = 16;

/** Pieces that cannot follow their movement, after which every other one is taken as it is. */
const UNMET: number = 16;

/** The indices of the midpoint and the two child midpoints in time order. */
const RISING: readonly number[] = [1, 0, 2];

/** Check away from the quarters only after all standard looks pass. */
const OFF_GRID_SHARE: number = Math.SQRT2 / 4;

/**
 * The greatest error of the second change of a piece over that of its rate at a quarter, by the length of the piece.
 *
 * A cubic with both ends right errs as `s² (1 - s)²`. The rate of that is 3/16 at a quarter, and its change is 2 at both ends.
 */
const BENT: number = 32 / 3;

/** Share of the tolerance below which two ends disagree with their rates by rounding alone. */
const ROUNDING: number = Math.sqrt(Number.EPSILON);

/**
 * Write a movement that is known at every second as one curve.
 *
 * Each piece has the value and the rate of the movement at both ends. It is halved until the
 * movement between them is met within the tolerance, so a quiet movement costs few readings.
 * One that no curve can follow is written as near as the halvings bring it, and is told once.
 *
 * Between two of the seconds nothing depends on what lies outside of them. So a time between
 * neighbours that stood beside each other before, and in which the movement is still the same,
 * keeps its pieces and is not read.
 *
 * A zero speed bound and matching stationary ends give a constant piece directly.
 * Without a bound the error is known at the compared seconds alone. With one a piece is written when the
 * bound covers all of it, or when it covers each time between two compared seconds beside what they miss
 * by. Where only the proof needs more readings, PROOF_LIMITS bounds the extra work. A measured
 * miss resumes ordinary fitting. The error of a cubic with both ends right is at most the fourth power of
 * its length over 384 times the greatest fourth rate, that of its rate the third power times the root
 * of 3 over 216, and that of the change of its rate the square over 12. One that neither the time allowed for a piece nor the digits let the bound cover is taken
 * by its compared seconds and given to `open`.
 *
 * @param props.seconds Seconds at which the movement may bend, rising, with its begin and end.
 * @param props.read Reads it. At a second at which it bends both sides are asked.
 * @param props.tolerance Greatest error of a value (absolute for a scalar, Euclidean distance for a place, half the shortest rotation angle in radians for an attitude).
 * @param props.rate Greatest error of the change of each component per second. Absent, only the values are compared.
 * @param props.change Greatest error of the change of that rate per second. Absent, it is not compared, and neither is
 *   it in a piece so short that the digits of the values say more than that.
 * @param props.shortest Seconds below which a piece is no longer halved.
 * @param props.bound Bounds the movement between two of its bends, as a proof of a fit does. `null` where nothing
 *   bounds it. A missing bound prompts a check away from the quarters before accepting
 *   a sampled piece. The interval remains open even when this check passes.
 * @param props.open Receives once the hull of all pieces that were met at their compared seconds and that nothing
 *   bounds between them. What is kept from `before` is not among them.
 * @param props.name What moves, for a finding.
 * @param props.tell Takes a finding without a place.
 * @param props.before An earlier answer to the same props but for the movement and its seconds.
 */
export function fitCurve(props: {
  readonly kind: IAutoMovieStagedCurve["kind"];
  readonly seconds: readonly number[];
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<INumbers>;
  readonly tolerance: number;
  readonly rate?: number;
  readonly change?: number;
  /** Check between the quarter points too, for periodic inputs whose derivatives enter a load. */
  readonly periodic?: boolean;
  readonly shortest?: number;
  readonly bound?: IFitProof["rates"];
  readonly open?: IFitProof["open"];
  readonly name: string;
  readonly tell: IPasses["tell"];
  readonly before?: IFittedBefore<IAutoMovieStagedCurve>;
}): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { kind, seconds, read, tolerance, rate = Infinity, change = Infinity, shortest = 0, name, before } = props;
  const width: IAutoMovieStagedCurve["width"] = kind === "scalar"
    ? 1
    : kind === "place"
      ? 3
      : 4;
  const stride: number = 4 * width;
  let capPieces: number = Math.max(16, seconds.length - 1);
  let outTimes: Float64Array = new Float64Array(capPieces + 1);
  let outCoeffs: Float64Array = new Float64Array(stride * capPieces);
  outTimes[0] = seconds[0]!;
  let writtenPieces: number = 0;
  let lastEnd: Float64Array | null = null;
  let unmet: number = 0;
  let openPieces: number = 0;
  const warnings: StagedFinding[] = [];
  const sampleRead = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<INumbers> => {
    const one: IAutoMovieStagingResult<INumbers> = read(second, side);
    if (one.success) {
      if (one.warnings?.length) warnings.push(...one.warnings);
      return one;
    }
    return warnings.length > 0
      ? { ...one, warnings: [...warnings, ...(one.warnings ?? [])] }
      : one;
  };
  // Single scratch buffer: fully consumed before recursive child calls.
  const piece: Float64Array = new Float64Array(stride);
  const write = (coefficients: Float64Array, end: number): void => {
    if (writtenPieces === capPieces) {
      capPieces *= 2;
      const nextTimes: Float64Array = new Float64Array(capPieces + 1);
      const nextCoeffs: Float64Array = new Float64Array(stride * capPieces);
      nextTimes.set(outTimes.subarray(0, writtenPieces + 1));
      nextCoeffs.set(outCoeffs.subarray(0, stride * writtenPieces));
      outTimes = nextTimes;
      outCoeffs = nextCoeffs;
    }
    outCoeffs.set(coefficients, stride * writtenPieces);
    ++writtenPieces;
    outTimes[writtenPieces] = end;
  };

  /** Second that followed each one before. */
  const next: ReadonlyMap<number, number> = new Map(
    before?.seconds.slice(1).map((second, index) => [
      before.seconds[index]!,
      second,
    ]),
  );
  let old: number = 0;
  /** Take over what was written from one second to its neighbour, if it still holds. */
  const keep = (start: number, end: number): boolean => {
    if (
      before === undefined ||
      next.get(start) !== end ||
      !before.isSame(start, end)
    )
      return false;
    const { times, coefficients } = before.curves;
    while (times[old]! < start) ++old;
    let sign: number = 1;
    if (lastEnd !== null && kind === "attitude") {
      let along: number = 0;
      for (let c: number = 0; c < width; ++c)
        along += lastEnd[c]! * coefficients[stride * old + 4 * c]!;
      if (along < 0) sign = -1;
    }
    for (; times[old]! < end; ++old) {
      for (let index: number = 0; index < stride; ++index)
        piece[index] = sign * coefficients[stride * old + index]!;
      write(piece, times[old + 1]!);
    }
    const last: number = times[old]! - times[old - 1]!;
    lastEnd = Float64Array.from({ length: width }, (_, c) =>
      AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4 * c, last));
    return true;
  };

  const { bound } = props;
  /** Both ends of what was met without a bound. */
  let unproved: { readonly start: number; readonly end: number } | null = null;
  // Four numbers that lie this far from a unit row are turned from it by the angle of this sine at most.
  const limit: number = kind === "attitude"
    ? AutoMovieGeometryMath.sin(Math.min(tolerance, Math.PI / 2))
    : tolerance;
  /** Whether the four numbers of an attitude keep their sign over a piece. Others have none. */
  const keepsSign = (greatest: Float64Array, length: number): boolean =>
    kind !== "attitude" || length * greatest[1]! < 1;
  /** How far some numbers lie from the piece, or their rates from its rates. */
  const missOf = (numbers: Float64Array, second: number, ofRates: boolean): Float64Array =>
    numbers.map((one, c) => (ofRates
      ? AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 4 * c, second)
      : AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4 * c, second)) - one);
  /** The errors at both ends of a piece, which has the value and the rate of the movement there. */
  const none: Float64Array = new Float64Array(width);
  /**
   * Whether the piece stays near the movement between its looks. There the error is a cubic
   * through both misses and their rates, and a rest that the fourth rate bounds. The rate of that cubic is
   * at most the greater rate and 3/2 of both misses over the time between them. The change of its rate runs
   * straight, so it is greatest at one of the looks. The position miss can also be bounded
   * from the chord by the two accelerations or from the nearer look by the sum of both
   * speeds times half the gap. The same travel argument bounds the rate error from
   * the two accelerations, which also bound the change of rate directly.
   * Without a bound, use the cubic of observed position and
   * velocity errors only to suggest a split. It cannot prove the fit.
   *
   * @param bend Greatest error of the change of the rate, `Infinity` where it is not compared.
   */
  const fitsGaps = (
    greatest: Float64Array | null,
    length: number,
    looks: readonly INumbers[],
    offsets: readonly number[],
    precision: number,
    bend: number,
  ): boolean => {
    if (greatest !== null && !keepsSign(greatest, length)) return false;
    let acceleration: number | undefined;
    let speed: number | undefined;
    let jerk: number | undefined;
    // The second derivative of the velocity error is bounded by the
    // source jerk and the constant third derivative of the fitted cubic.
    const jerkOfError = (): number => {
      if (jerk !== undefined) return jerk;
      jerk = greatest?.[3] ?? Infinity;
      if (Number.isFinite(jerk))
        for (let c = 3; c < piece.length; c += 4) jerk += 6 * Math.abs(piece[c]!);
      return jerk;
    };
    let before: number = 0;
    let off: Float64Array = none;
    let slip: Float64Array = none;
    let miss: number = precision;
    let drift: number = 0;
    for (let gap: number = 0; gap <= RISING.length; ++gap) {
      const look: INumbers | undefined = looks[RISING[gap]!];
      const at: number = look === undefined ? length : offsets[RISING[gap]!]!;
      const nextOff: Float64Array = look === undefined ? none : missOf(look.values, at, false);
      const nextSlip: Float64Array = look === undefined ? none : missOf(look.rates, at, true);
      const nextMiss: number = look === undefined ? precision : lengthOf(nextOff);
      const nextDrift: number = lengthOf(nextSlip);
      const span: number = at - before;
      const fourth: number = greatest === null ? 0 : greatest[4]!;
      if (!(boundGap([miss, nextMiss], [drift, nextDrift], fourth, span) <= limit)) {
        if (greatest === null) return false;
        acceleration ??= greatest[2]! + cubicAcceleration(piece, length);
        const ends: number = Math.max(miss, nextMiss);
        if (!(ends + chordRest(acceleration, span) <= limit)) {
          if (ends + speedRest(greatest[1]!, span) <= limit)
            speed ??= greatest[1]! + curveVariation({ coefficients: piece, seconds: length }, false)[1]!;
          if (speed === undefined || !(ends + speedRest(speed, span) <= limit)) {
            const driftBound = Math.max(drift, nextDrift) + chordRest(jerkOfError(), span);
            if (!(ends + speedRest(driftBound, span) <= limit)) return false;
          }
        }
      }
      if (greatest !== null && rate !== Infinity) {
        const ends = Math.max(drift, nextDrift);
        if (!(ends + (3 / 2) * (miss + nextMiss) / span + restOfRate(greatest, span) <= rate)) {
          acceleration ??= greatest[2]! + cubicAcceleration(piece, length);
          if (!(ends + Math.min(speedRest(acceleration, span), chordRest(jerkOfError(), span)) <= rate))
            return false;
        }
      }
      if (greatest !== null && bend !== Infinity) {
        // Twice the precision over the squared time, six times, is what the digits of both misses add.
        const rest: number = restOfChange(greatest, span) + (12 * precision) / (span * span);
        const bent = (first: number, second: number): number => lengthOf(off.map((one, c) =>
          (6 * (nextOff[c]! - one)) / (span * span) - (first * slip[c]! + second * nextSlip[c]!) / span));
        if (!(Math.max(bent(4, 2), bent(2, 4)) + rest <= bend)) {
          acceleration ??= greatest[2]! + cubicAcceleration(piece, length);
          // The mean acceleration error is the velocity difference over
          // the gap. Jerk bounds the deviation from that mean by J h / 2.
          if (!(acceleration * (1 + BOUND_ROUNDING) <= bend) &&
            !((drift + nextDrift) * (1 + BOUND_ROUNDING) / span + speedRest(jerkOfError(), span) <= bend))
            return false;
        }
      }
      before = at;
      off = nextOff;
      slip = nextSlip;
      miss = nextMiss;
      drift = nextDrift;
    }
    return true;
  };

  const lay = (
    start: number,
    end: number,
    from: INumbers,
    to: INumbers,
    depth: number,
    parentMiss: number,
    stallStreak: number,
    proving: number,
    preMid: INumbers | null,
  ): IAutoMovieStagingResult<null> => {
    const length: number = end - start;
    // Bound the rounding of a difference of two frames in their common axes. The frames may come
    // through longer links than their own size shows, so a vanishing share of the tolerance counts
    // as rounding too.
    let scale: number = 0;
    for (let c: number = 0; c < width; ++c)
      scale =
        Math.max(scale, Math.abs(from.values[c]!) + Math.abs(to.values[c]!));
    const precision: number = Math.min(
      tolerance,
      Math.max(Number.EPSILON * scale, ROUNDING * tolerance),
    );
    // Two values that err by a digit give a change of the rate that errs by 12 digits over the squared time.
    // A piece in which that alone is more than what is allowed is judged by its values.
    const bend: number = change * length * length >= 12 * Number.EPSILON * Math.max(1, scale)
      ? change
      : Infinity;
    const greatest: Float64Array | null = bound === undefined ? null : bound(start, end);
    // The two endpoints are on the interior sides of this particular bend
    // interval. Equal endpoints alone would miss a return trip.
    if (greatest !== null && greatest[1] === 0 && !props.periodic &&
      from.values.every((value, c) =>
        value === to.values[c] && from.rates[c] === 0 && to.rates[c] === 0)) {
      piece.fill(0);
      for (let c = 0; c < width; ++c) piece[4 * c] = from.values[c]!;
      write(piece, end);
      lastEnd = to.values;
      return { success: true, value: null };
    }
    const isBounded: boolean = greatest !== null && keepsSign(greatest, length) &&
      precision + cubicRest(greatest[4]!, length) <= limit && restOfRate(greatest, length) <= rate &&
      (bend === Infinity || (12 * precision) / (length * length) + restOfChange(greatest, length) <= bend);
    const looks: INumbers[] = [];
    const lookOffsets: number[] = [];
    // Compute each quarter on its child's clock. Rounding a parent fraction
    // directly can select a different instant from the child's midpoint.
    const middle: number = start + length / 2;
    // A piece that the bound covers needs its middle alone, whose rate may write it.
    for (let look: number = 0; look < (isBounded ? 1 : RISING.length); ++look) {
      const sampleTime: number = look === 0 ? middle : look === 1
        ? start + (middle - start) / 2
        : middle + (end - middle) / 2;
      const known = look === 0 ? preMid : sampleTime === middle ? looks[0]! : null;
      if (known !== null) {
        looks.push(nearSide(kind, known, from.values));
        lookOffsets.push(
          sampleTime <= start
            ? 0
            : sampleTime >= end
              ? length
              : sampleTime - start,
        );
        continue;
      }
      if (sampleTime <= start) {
        looks.push(from);
        lookOffsets.push(0);
        continue;
      }
      if (sampleTime >= end) {
        looks.push(to);
        lookOffsets.push(length);
        continue;
      }
      const one: IAutoMovieStagingResult<INumbers> = sampleRead(sampleTime, "right");
      if (!one.success) return one;
      looks.push(nearSide(kind, one.value, from.values));
      lookOffsets.push(sampleTime - start);
    }
    for (let c: number = 0; c < width; ++c)
      writeMotionPiece(
        piece, 4 * c, length, from.values[c]!, from.rates[c]!, to.values[c]!, to.rates[c]!,
        lookOffsets[0]!, looks[0]!.rates[c]!, precision,
      );
    // Nobody knows the change of the rate at one second, so its error is taken from that of the rate.
    const most: number = Math.min(rate, bend === Infinity ? Infinity : (bend * length) / BENT);
    let worst: number = 0;
    const checkLook = (sample: INumbers, second: number): void => {
      const { values, rates } = sample;
      if (kind === "place") {
        let sumSq: number = 0;
        for (let c: number = 0; c < 3; ++c) {
          const diff: number =
            AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4 * c, second) -
            values[c]!;
          sumSq += diff * diff;
        }
        const valueMiss: number = Math.sqrt(sumSq);
        const valueRatio: number = tolerance > 0
          ? valueMiss / tolerance
          : valueMiss > 0
            ? Infinity
            : 0;
        if (valueRatio > worst) worst = valueRatio;
        if (most !== Infinity) {
          let rateSq: number = 0;
          for (let c: number = 0; c < 3; ++c) {
            const diff: number =
              AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 4 * c, second) -
              rates[c]!;
            rateSq += diff * diff;
          }
          const rateMiss: number = Math.sqrt(rateSq);
          const rateRatio: number = most > 0
            ? rateMiss / most
            : rateMiss > 0
              ? Infinity
              : 0;
          if (rateRatio > worst) worst = rateRatio;
        }
        return;
      }
      if (kind === "attitude") {
        const valueMiss: number = attitudeCurveMiss(
          AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, second),
          AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 4, second),
          AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 8, second),
          AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 12, second),
          values[0]!,
          values[1]!,
          values[2]!,
          values[3]!,
        );
        const valueRatio: number = tolerance > 0
          ? valueMiss / tolerance
          : valueMiss > 0
            ? Infinity
            : 0;
        if (valueRatio > worst) worst = valueRatio;
        if (most !== Infinity) {
          let rateSq: number = 0;
          for (let c: number = 0; c < 4; ++c) {
            const diff: number =
              AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 4 * c, second) -
              rates[c]!;
            rateSq += diff * diff;
          }
          const rateMiss: number = Math.sqrt(rateSq);
          const rateRatio: number = most > 0
            ? rateMiss / most
            : rateMiss > 0
              ? Infinity
              : 0;
          if (rateRatio > worst) worst = rateRatio;
        }
        return;
      }
      const valueMiss: number = Math.abs(
        AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, second) - values[0]!,
      );
      const valueRatio: number = tolerance > 0
        ? valueMiss / tolerance
        : valueMiss > 0
          ? Infinity
          : 0;
      if (valueRatio > worst) worst = valueRatio;
      if (most !== Infinity) {
        const rateMiss: number = Math.abs(
          AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 0, second) - rates[0]!,
        );
        const rateRatio: number = most > 0
          ? rateMiss / most
          : rateMiss > 0
            ? Infinity
            : 0;
        if (rateRatio > worst) worst = rateRatio;
      }
    };
    for (let look: number = 0; look < looks.length; ++look)
      checkLook(looks[look]!, lookOffsets[look]!);
    const estimated: boolean = bound !== undefined && greatest === null && kind !== "attitude" &&
      worst <= 1 && !fitsGaps(null, length, looks, lookOffsets, precision, bend);
    const isProved: boolean = isBounded ||
      (worst <= 1 && greatest !== null && fitsGaps(greatest, length, looks, lookOffsets, precision, bend));
    // Reserve the ordinary halving budget for a real miss, including an
    // excursion indicated by the sampled errors and their slopes.
    const proofOnly = greatest !== null && !isProved && worst <= 1 &&
      (kind === "attitude" || fitsGaps(null, length, looks, lookOffsets, precision, bend));
    const exhausted = proofOnly &&
      (proving >= PROOF_LIMITS.halvings || openPieces >= PROOF_LIMITS.unmet);
    // A movement can return to the same place and speed at every quarter.
    // A reader that asked for a proof still needs its best fit when the producer has none.
    if (!estimated && worst <= 1 && (props.periodic || exhausted || (bound !== undefined && greatest === null))) {
      const sampleTime: number = start + OFF_GRID_SHARE * length;
      if (sampleTime > start && sampleTime < end) {
        const extra: IAutoMovieStagingResult<INumbers> = sampleRead(sampleTime, "right");
        if (!extra.success) return extra;
        checkLook(nearSide(kind, extra.value, from.values), sampleTime - start);
      }
    }
    const canHalve: boolean = middle > start && middle < end;
    if (!canHalve) {
      // No strictly interior binary64 time exists to sample; treat a genuine endpoint jump
      // exceeding `tolerance` as unmet while allowing smooth ULP-width spans.
      let jump: number;
      if (kind === "place") {
        const dx: number = to.values[0]! - from.values[0]!;
        const dy: number = to.values[1]! - from.values[1]!;
        const dz: number = to.values[2]! - from.values[2]!;
        jump = Math.sqrt(dx * dx + dy * dy + dz * dz);
      } else if (kind === "attitude") {
        jump = halfAngleBetween(
          from.values[0]!,
          from.values[1]!,
          from.values[2]!,
          from.values[3]!,
          to.values[0]!,
          to.values[1]!,
          to.values[2]!,
          to.values[3]!,
        );
      } else {
        jump = Math.abs(to.values[0]! - from.values[0]!);
      }
      const jumpRatio: number =
        tolerance > 0 ? jump / tolerance : jump > 0 ? Infinity : 0;
      if (jumpRatio > worst) worst = jumpRatio;
    }
    const isMet: boolean = worst <= 1;
    const isCovered: boolean = greatest === null ? !estimated : isProved || exhausted;
    const nextStreak: number =
      depth > 0 && worst >= STALL * parentMiss ? stallStreak + 1 : 0;
    // Stop at `shortest` once at least `SHORTEST_HALVINGS` halvings have run (or earlier if
    // halving stops reducing the miss), so smooth short input spans (< tolerance.time) converge
    // without letting longer spans subdivide C^1 kinks past `shortest`.
    const stalled: boolean =
      (depth >= STALL_DEPTH && nextStreak >= STALL_STREAK) ||
      (length <= shortest &&
        (depth >= SHORTEST_HALVINGS ||
          (depth > 0 && worst >= STALL * parentMiss)));
    if ((isMet && isCovered) || !canHalve || depth === HALVINGS || unmet === UNMET || stalled) {
      if (!isMet && unmet < UNMET && ++unmet === 1)
        props.tell(
          stagingFinding({
            kind: "undecided",
            segments: [],
            value: middle,
            expected: "A movement without a jump",
            reason: `${name} could not be followed by a curve near ${middle} s. The nearest curve is played.`,
            fix: "Begin or end a statement at the second at which it changes its course.",
          }),
        );
      if (isMet && !isProved) {
        if (proofOnly) ++openPieces;
        unproved = { start: unproved === null ? start : unproved.start, end };
      }
      write(piece, end);
      lastEnd = to.values;
      return { success: true, value: null };
    }
    // Each quarter point supplies the midpoint of its half, if it was read.
    const nextProof = isMet && proofOnly ? proving + 1 : 0;
    const first: IAutoMovieStagingResult<null> = lay(
      start,
      middle,
      from,
      looks[0]!,
      depth + 1,
      worst,
      nextStreak,
      nextProof,
      looks[1] ?? null,
    );
    return first.success
      ? lay(
          middle,
          end,
          looks[0]!,
          nearSide(kind, to, looks[0]!.values),
          depth + 1,
          worst,
          nextStreak,
          nextProof,
          looks[2] ?? null,
        )
      : first;
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const start: number = seconds[index - 1]!;
    const end: number = seconds[index]!;
    if (end <= start || keep(start, end)) continue;
    const from: IAutoMovieStagingResult<INumbers> = sampleRead(start, "right");
    if (!from.success) return from;
    const to: IAutoMovieStagingResult<INumbers> = sampleRead(end, "left");
    if (!to.success) return to;
    const begin: INumbers = nearSide(
      kind,
      from.value,
      lastEnd ?? from.value.values,
    );
    const laid: IAutoMovieStagingResult<null> = lay(
      start,
      end,
      begin,
      nearSide(kind, to.value, begin.values),
      0,
      Infinity,
      0,
      0,
      null,
    );
    if (!laid.success) return laid;
  }
  const left = unproved as { readonly start: number; readonly end: number } | null;
  if (left !== null) {
    if (props.open) props.open(left.start, left.end);
    else if (bound !== undefined)
      props.tell(stagingFinding({
        kind: "undecided",
        severity: "warning",
        segments: [],
        value: `${left.start} to ${left.end} s`,
        expected: "A curve within tolerance between readings",
        reason: `${name} met the sampled values but its error between readings could not be bounded within tolerance.`,
        fix: "Key the movement at its changes of course or supply tighter bounds on its rates.",
      }), left.start);
  }
  return {
    success: true,
    value: {
      kind,
      width,
      times: writtenPieces === capPieces
        ? outTimes
        : outTimes.slice(0, writtenPieces + 1),
      coefficients: writtenPieces === capPieces
        ? outCoeffs
        : outCoeffs.slice(0, stride * writtenPieces),
    },
    ...(warnings.length > 0 ? { warnings } : {}),
  };
}

/**
 * Greatest error of the rate of the cubic whose value `cubicRest` bounds.
 *
 * @reference Birkhoff & Priver (1967), "Hermite interpolation errors for derivatives", J. Math. Phys. 46.
 */
function restOfRate(greatest: Float64Array, span: number): number {
  return ((1 + BOUND_ROUNDING) * Math.sqrt(3) * greatest[4]! * span * span * span) / 216;
}

/**
 * Greatest error of the change of the rate of that cubic.
 *
 * @reference Birkhoff & Priver (1967), "Hermite interpolation errors for derivatives", J. Math. Phys. 46.
 */
function restOfChange(greatest: Float64Array, span: number): number {
  return ((1 + BOUND_ROUNDING) * greatest[4]! * span * span) / 12;
}

/** Share of parent miss above which a split counts as non-improving. */
const STALL: number = 0.95;

/** Consecutive non-improving halvings required before declaring a jump discontinuity stall. */
const STALL_STREAK: number = 6;

/** Minimum halving depth before a jump stall may stop refinement, protecting localized smooth pulses. */
const STALL_DEPTH: number = 8;

/** Maximum halvings allowed for an input knot span that starts at or below `shortest`. */
const SHORTEST_HALVINGS: number = 4;

/**
 * Combined attitude approximation miss for a fitted polynomial quaternion `q` against
 * a target quaternion `p`: bounds both half of the shortest normalized rotation angle
 * (`halfAngleBetween`) and the unnormalized quaternion distance `||q - sign*up||` to the
 * target unit quaternion so polynomial cubics remain close to the unit sphere without
 * distorting orientation or angular velocity across large spans.
 */
function attitudeCurveMiss(
  q0: number,
  q1: number,
  q2: number,
  q3: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number {
  const qNorm: number = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3);
  const pNorm: number = Math.sqrt(p0 * p0 + p1 * p1 + p2 * p2 + p3 * p3);
  const hasDirection: boolean = qNorm > 0 && pNorm > 0;
  if (!hasDirection) return qNorm === pNorm ? 0 : Infinity;
  const uq0: number = q0 / qNorm;
  const uq1: number = q1 / qNorm;
  const uq2: number = q2 / qNorm;
  const uq3: number = q3 / qNorm;
  const up0: number = p0 / pNorm;
  const up1: number = p1 / pNorm;
  const up2: number = p2 / pNorm;
  const up3: number = p3 / pNorm;
  const sign: number = uq0 * up0 + uq1 * up1 + uq2 * up2 + uq3 * up3 < 0 ? -1 : 1;
  const d0: number = uq0 - sign * up0;
  const d1: number = uq1 - sign * up1;
  const d2: number = uq2 - sign * up2;
  const d3: number = uq3 - sign * up3;
  const halfAngle: number = 2 * AutoMovieGeometryMath.asin(
    Math.min(1, 0.5 * Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3)),
  );
  const r0: number = q0 - sign * up0;
  const r1: number = q1 - sign * up1;
  const r2: number = q2 - sign * up2;
  const r3: number = q3 - sign * up3;
  const chord: number = Math.sqrt(r0 * r0 + r1 * r1 + r2 * r2 + r3 * r3);
  return Math.max(halfAngle, chord);
}

/**
 * Half of the shortest rotation angle between two quaternions after normalization, in radians.
 * Uses `2 * asin(||uq - sign*up|| / 2)` so small angular errors retain full binary64 precision
 * and antipodal signs `q` and `-q` measure identically.
 */
function halfAngleBetween(
  q0: number,
  q1: number,
  q2: number,
  q3: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number {
  const qNorm: number = Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3);
  const pNorm: number = Math.sqrt(p0 * p0 + p1 * p1 + p2 * p2 + p3 * p3);
  const hasDirection: boolean = qNorm > 0 && pNorm > 0;
  if (!hasDirection) return qNorm === pNorm ? 0 : Infinity;
  const uq0: number = q0 / qNorm;
  const uq1: number = q1 / qNorm;
  const uq2: number = q2 / qNorm;
  const uq3: number = q3 / qNorm;
  const up0: number = p0 / pNorm;
  const up1: number = p1 / pNorm;
  const up2: number = p2 / pNorm;
  const up3: number = p3 / pNorm;
  const sign: number = uq0 * up0 + uq1 * up1 + uq2 * up2 + uq3 * up3 < 0 ? -1 : 1;
  const d0: number = uq0 - sign * up0;
  const d1: number = uq1 - sign * up1;
  const d2: number = uq2 - sign * up2;
  const d3: number = uq3 - sign * up3;
  return 2 * AutoMovieGeometryMath.asin(
    Math.min(1, 0.5 * Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3)),
  );
}

/** Write an attitude on the side of another one, since both signs of all four numbers are one. */
function nearSide(
  kind: IAutoMovieStagedCurve["kind"],
  one: INumbers,
  other: Float64Array,
): INumbers {
  if (
    kind !== "attitude" ||
    one.values.reduce((sum, value, c) => sum + value * other[c]!, 0) >= 0
  )
    return one;
  return {
    values: one.values.map((value) => -value),
    rates: one.rates.map((rate) => -rate),
  };
}

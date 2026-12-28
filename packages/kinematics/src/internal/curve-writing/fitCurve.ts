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
import type { IPasses } from "../leg-solving/IPasses";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IFittedBefore } from "./IFittedBefore";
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

/** The midpoint and both half-piece midpoints, so a rate error on either side is visible. */
const LOOKS: readonly number[] = [1 / 2, 1 / 4, 3 / 4];

/** Off-grid periodic check share, evaluated only when all standard looks already pass. */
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
 * @param props.seconds Seconds at which the movement may bend, rising, with its begin and end.
 * @param props.read Reads it. At a second at which it bends both sides are asked.
 * @param props.tolerance Greatest error of a value (absolute for a scalar, Euclidean distance for a place, half the shortest rotation angle in radians for an attitude).
 * @param props.rate Greatest error of the change of each component per second. Absent, only the values are compared.
 * @param props.change Greatest error of the change of that rate per second. Absent, it is not compared, and neither is
 *   it in a piece so short that the digits of the values say more than that.
 * @param props.shortest Seconds below which a piece is no longer halved.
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

  const lay = (
    start: number,
    end: number,
    from: INumbers,
    to: INumbers,
    depth: number,
    parentMiss: number,
    stallStreak: number,
    preMid: INumbers | null,
  ): IAutoMovieStagingResult<null> => {
    const length: number = end - start;
    const looks: INumbers[] = [];
    const lookOffsets: number[] = [];
    for (let look: number = 0; look < LOOKS.length; ++look) {
      const sampleTime: number = start + LOOKS[look]! * length;
      if (look === 0 && preMid !== null) {
        looks.push(nearSide(kind, preMid, from.values));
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
    for (let c: number = 0; c < width; ++c)
      writeMotionPiece(
        piece, 4 * c, length, from.values[c]!, from.rates[c]!, to.values[c]!, to.rates[c]!,
        lookOffsets[0]!, looks[0]!.rates[c]!, precision,
      );
    // Two values that err by a digit give a change of the rate that errs by 12 digits over the squared time.
    // A piece in which that alone is more than what is allowed is judged by its values.
    const isReadable: boolean = change * length * length >=
      12 * Number.EPSILON * Math.max(1, scale);
    // Nobody knows the change of the rate at one second, so its error is taken from that of the rate.
    const most: number = Math.min(
      rate,
      change === Infinity || !isReadable ? Infinity : (change * length) / BENT,
    );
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
    if (props.periodic && worst <= 1) {
      const sampleTime: number = start + OFF_GRID_SHARE * length;
      if (sampleTime > start && sampleTime < end) {
        const extra: IAutoMovieStagingResult<INumbers> = sampleRead(sampleTime, "right");
        if (!extra.success) return extra;
        checkLook(nearSide(kind, extra.value, from.values), sampleTime - start);
      }
    }
    const middle: number = start + (end - start) / 2;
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
    if (isMet || !canHalve || depth === HALVINGS || unmet === UNMET || stalled) {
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
      write(piece, end);
      lastEnd = to.values;
      return { success: true, value: null };
    }
    // Each quarter point supplies the midpoint of its half.
    const first: IAutoMovieStagingResult<null> = lay(
      start,
      middle,
      from,
      looks[0]!,
      depth + 1,
      worst,
      nextStreak,
      looks[1]!,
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
          looks[2]!,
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
      null,
    );
    if (!laid.success) return laid;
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
  if (!(qNorm > 0 && pNorm > 0)) return qNorm === pNorm ? 0 : Infinity;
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
  if (!(qNorm > 0 && pNorm > 0)) return qNorm === pNorm ? 0 : Infinity;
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

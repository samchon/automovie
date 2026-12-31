import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingAdditionWave,
} from "@automovie/interface";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";
import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { countCubics } from "./countCubics";
import { scalarPieces } from "./scalarPieces";

/**
 * Write a sum of sines as pieces that miss it by no more than a tolerance.
 *
 * The phase is the integral of the passes per second from the first second on, so a period that
 * changes never makes it jump. Sine `k` is `sin(2π (k φ + s))`. Its fourth derivative is bounded
 * from the least period of each piece and the greatest changes of it, by the rule of Faà di
 * Bruno, and a period that stays gives the plain `(2π k / P)⁴`. No piece lasts so long that the
 * period changes by more than its least value, which keeps the integral over ten places exact
 * to rounding.
 *
 * Where the period stays, the samples lie equal steps apart, so a sample turns the one before it
 * and only every few samples are read from the trigonometric functions. The last sample of a
 * piece and of a repeated period is always read.
 *
 * @param periods Seconds of a period over the seconds that are asked.
 * @param tolerance Maximum value error.
 * @param ratePerRadian When requested, bound the slope error per radian of the base phase as well.
 * @returns The wave, the number of pieces where it takes more than a curve may have, or where
 *   the period stops.
 */
export function writeWave(
  sines: readonly IAutoMovieStagingAdditionWave.ISine[],
  periods: IAutoMovieStagedCurve,
  tolerance: number,
  ratePerRadian?: number,
  writeSineCosine = AutoMovieGeometryBinary64Operations.writeSineCosine,
): IAutoMovieStagedCurve | number | IStopped {
  const { cubicRange, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const whole: number = 2 * Math.PI;
  const nPeriodPieces: number = periods.times.length - 1;
  let outTimes: Float64Array = new Float64Array(0);
  let outCoeffs: Float64Array = new Float64Array(0);
  let writtenPieces: number = 0;
  let phase: number = 0;
  const sample: Float64Array = new Float64Array(2);
  /** Sine and cosine of each sine at the last sample, then of its turn over one step. */
  const turning: Float64Array = new Float64Array(4 * sines.length);
  const restart: number = restartSteps();
  for (let piece: number = 0; piece < nPeriodPieces; ++piece) {
    const begin: number = periods.times[piece]!;
    const end: number = periods.times[piece + 1]!;
    const seconds: number = end - begin;
    const least = cubicRange(periods.coefficients, 4 * piece, 0, seconds);
    if (least.least <= 0)
      return { second: begin + least.leastAt, period: least.least };
    const first: number = greatest(piece, seconds, 1);
    const second: number = greatest(piece, seconds, 2);
    const third: number = 6 * Math.abs(periods.coefficients[4 * piece + 3]!);
    let fourth: number = 0;
    for (let index: number = 0; index < sines.length; ++index)
      fourth += Math.abs(sines[index]!.amplitude) *
        bend(
          (whole * (index + 1)) / least.least,
          first / least.least,
          second / least.least,
          third / least.least,
        );
    // Use the slowest base phase speed on the span. Adding a faint upper
    // harmonic must never relax the rate bound for the other harmonics.
    // For the Hermite residual E on a piece of length h, use the divided difference
    // E[0,0,h,x,x] and the value error bound x²(h-x)² M4/24. On the first
    // half this gives |E'| <= 2 x (h-x)² M4/24 <= h³ M4/81. Reflect on
    // the second half. A value-only count can miss the rate between knots.
    const forRate = ratePerRadian !== undefined && fourth > 0
      ? Math.ceil(seconds * AutoMovieGeometryMath.pow(fourth / (81 * ratePerRadian * (whole / least.greatest)), 1 / 3))
      : 0;
    // The product may need every knot, even where the wave alone can repeat.
    const count: number = Math.max(
      forRate,
      countCubics(seconds, fourth, tolerance),
      Math.ceil((seconds * first) / least.least),
    );
    if (writtenPieces + count > MOST_PIECES) return writtenPieces + count;
    // Repeat periodic constant-period waves once their unrolled count is large enough to benefit from compression.
    if (periods.times.length === 2 && first === 0 && count >= COMPRESS_PIECES) {
      const period: number = periods.coefficients[0]!;
      const wholeCycles: number = Math.round(seconds / period);
      const periodEnd: number = begin + period;
      if (
        wholeCycles >= 2 &&
        wholeCycles * period === seconds &&
        periodEnd + (wholeCycles - 1) * (periodEnd - begin) === end
      ) {
        const countOne: number = Math.ceil(count / wholeCycles);
        // Rounding each cycle up can exceed the budget even when the
        // uniform count fits. A later scale can unroll all these pieces.
        const expanded = countOne * wholeCycles;
        if (expanded > MOST_PIECES) return expanded;
        const repTimes: Float64Array = new Float64Array(countOne + 1);
        const repCoeffs: Float64Array = new Float64Array(4 * countOne);
        repTimes[0] = begin;
        readInto(0, period);
        if (restart > 1) prepareTurns(1 / countOne);
        let value: number = sample[0]!;
        let rate: number = sample[1]!;
        for (let step: number = 1; step <= countOne; ++step) {
          const u: number = (period * step) / countOne;
          const before: number = (period * (step - 1)) / countOne;
          if (step % restart === 0 || step === countOne) readInto(u / period, period);
          else turnInto(period);
          const nextValue: number = sample[0]!;
          const nextRate: number = sample[1]!;
          writeCubicPiece(
            repCoeffs,
            4 * (step - 1),
            u - before,
            value,
            rate,
            nextValue,
            nextRate,
          );
          repTimes[step] = step === countOne ? begin + period : begin + u;
          value = nextValue;
          rate = nextRate;
        }
        return {
          ...scalarPieces(repTimes, repCoeffs),
          repeats: { count: wholeCycles, rise: Float64Array.of(0) },
        };
      }
    }
    ensureCapacity(writtenPieces + count);
    if (writtenPieces === 0) outTimes[0] = periods.times[0]!;
    readInto(phase, cubicValue(periods.coefficients, 4 * piece, 0));
    let value: number = sample[0]!;
    let rate: number = sample[1]!;
    const from: number = phase;
    const basePeriod: number = periods.coefficients[4 * piece]!;
    const periodSlope: number = periods.coefficients[4 * piece + 1]!;
    const isAffinePeriod: boolean =
      first !== 0 &&
      periodSlope !== 0 &&
      periods.coefficients[4 * piece + 2] === 0 &&
      periods.coefficients[4 * piece + 3] === 0 &&
      basePeriod > 0;
    const endRatio: number = isAffinePeriod ? (periodSlope * seconds) / basePeriod : 0;
    // The count is at least the change of the period over its least value and stays within MOST_PIECES, so the
    // ratio keeps clear of -1, where the logarithm loses its digits.
    const useAffinePhase: boolean =
      isAffinePeriod &&
      endRatio < Infinity &&
      Math.abs(endRatio) >= STEADY &&
      AutoMovieGeometryMath.log1p(endRatio) / periodSlope < Infinity;
    // A period that stays turns every sine by one angle from each sample to the next.
    const turns: boolean = first === 0 && restart > 1;
    if (turns) prepareTurns(seconds / count / basePeriod);
    for (let step: number = 1; step <= count; ++step) {
      const u: number = (seconds * step) / count;
      const before: number = (seconds * (step - 1)) / count;
      if (first === 0) {
        phase = from + u / basePeriod;
      } else if (useAffinePhase) {
        const ratio: number = (periodSlope * u) / basePeriod;
        // An underflowing ratio has lost the elapsed time. Its passes are summed.
        phase = ratio !== 0
          ? from + AutoMovieGeometryMath.log1p(ratio) / periodSlope
          : phase + passes(piece, before, u);
      } else {
        phase += passes(piece, before, u);
      }
      if (turns && step % restart !== 0 && step !== count) turnInto(basePeriod);
      else readInto(phase, cubicValue(periods.coefficients, 4 * piece, u));
      const nextValue: number = sample[0]!;
      const nextRate: number = sample[1]!;
      writeCubicPiece(
        outCoeffs,
        4 * writtenPieces,
        u - before,
        value,
        rate,
        nextValue,
        nextRate,
      );
      ++writtenPieces;
      outTimes[writtenPieces] = step === count ? end : begin + u;
      value = nextValue;
      rate = nextRate;
    }
  }
  const finalTimes: Float64Array = writtenPieces + 1 === outTimes.length
    ? outTimes
    : outTimes.slice(0, writtenPieces + 1);
  const finalCoeffs: Float64Array = 4 * writtenPieces === outCoeffs.length
    ? outCoeffs
    : outCoeffs.slice(0, 4 * writtenPieces);
  return scalarPieces(finalTimes, finalCoeffs);

  function ensureCapacity(neededPieces: number): void {
    if (outTimes.length >= neededPieces + 1) return;
    let nextPieces: number = outCoeffs.length >>> 2;
    if (nextPieces === 0) nextPieces = neededPieces;
    else while (nextPieces < neededPieces) nextPieces *= 2;
    const nextTimes: Float64Array = new Float64Array(nextPieces + 1);
    const nextCoeffs: Float64Array = new Float64Array(4 * nextPieces);
    if (writtenPieces > 0) {
      nextTimes.set(outTimes.subarray(0, writtenPieces + 1));
      nextCoeffs.set(outCoeffs.subarray(0, 4 * writtenPieces));
    }
    outTimes = nextTimes;
    outCoeffs = nextCoeffs;
  }

  function greatest(piece: number, seconds: number, order: 1 | 2): number {
    const range = cubicRange(
      periods.coefficients,
      4 * piece,
      0,
      seconds,
      order,
    );
    return Math.max(-range.least, range.greatest);
  }

  /** Passes between two seconds of a piece. */
  function passes(piece: number, from: number, to: number): number {
    const half: number = (to - from) / 2;
    let sum: number = 0;
    for (let i: number = 0; i < GAUSS_LEGENDRE_10.length; ++i) {
      const point = GAUSS_LEGENDRE_10[i]!;
      sum +=
        point[1] / cubicValue(periods.coefficients, 4 * piece, from + half + half * point[0]);
    }
    return half * sum;
  }

  function readInto(at: number, period: number): void {
    let value: number = 0;
    let rate: number = 0;
    for (let index: number = 0; index < sines.length; ++index) {
      const { amplitude, phase: ahead } = sines[index]!;
      const harmonic: number = index + 1;
      const share: number = harmonic * at + ahead;
      const angle: number = whole * (share - Math.floor(share));
      writeSineCosine(angle, sample, 0);
      turning[4 * index] = sample[0]!;
      turning[4 * index + 1] = sample[1]!;
      value += amplitude * sample[0]!;
      rate += ((amplitude * whole * harmonic) / period) * sample[1]!;
    }
    sample[0] = value;
    sample[1] = rate;
  }

  /** Keep the turn of each sine over a step of the base phase, in passes. */
  function prepareTurns(passed: number): void {
    for (let index: number = 0; index < sines.length; ++index) {
      const share: number = (index + 1) * passed;
      writeSineCosine(whole * (share - Math.floor(share)), turning, 4 * index + 2);
    }
  }

  /** Read the wave one step on by turning the last sample of each sine. */
  function turnInto(period: number): void {
    let value: number = 0;
    let rate: number = 0;
    for (let index: number = 0; index < sines.length; ++index) {
      const at: number = 4 * index;
      const sine: number = turning[at]!;
      const cosine: number = turning[at + 1]!;
      const nextSine: number = sine * turning[at + 3]! + cosine * turning[at + 2]!;
      const nextCosine: number = cosine * turning[at + 3]! - sine * turning[at + 2]!;
      turning[at] = nextSine;
      turning[at + 1] = nextCosine;
      const { amplitude } = sines[index]!;
      value += amplitude * nextSine;
      rate += ((amplitude * whole * (index + 1)) / period) * nextCosine;
    }
    sample[0] = value;
    sample[1] = rate;
  }

  /**
   * Steps from one direct reading to the next. A turn adds no more than {@link TURN_ERROR} to
   * the error of a unit sine, so the turns between two readings take no more than
   * {@link TURN_SHARE} of the value tolerance and of the slope tolerance.
   */
  function restartSteps(): number {
    let values: number = 0;
    let slopes: number = 0;
    for (let index: number = 0; index < sines.length; ++index) {
      values += Math.abs(sines[index]!.amplitude);
      slopes += Math.abs(sines[index]!.amplitude) * (index + 1);
    }
    const spare: number = TURN_SHARE * Math.min(
      values > 0 ? tolerance / values : Infinity,
      ratePerRadian !== undefined && slopes > 0 ? ratePerRadian / slopes : Infinity,
    );
    return Math.max(1, Math.min(TURN_STEPS, Math.floor(spare / TURN_ERROR)));
  }

  /**
   * Greatest fourth derivative of the sine of an angle that turns by at most `speed` a second.
   *
   * @param change Greatest first derivative of the period, as a share of the least period. The
   *   second and the third one follow.
   */
  function bend(
    speed: number,
    change: number,
    second: number,
    third: number,
  ): number {
    const square: number = speed * speed;
    const two: number = speed * change;
    const three: number = speed * (2 * change * change + second);
    const four: number = speed *
      (6 * change * change * change +
      6 * change * second +
      third);
    return square * square +
      6 * square * two +
      3 * two * two +
      4 * speed * three +
      four;
  }
}

/** Most turns from one direct reading of the sines to the next. */
const TURN_STEPS: number = 64;

/** Bound of the error that one turn adds to the sine and cosine of a unit circle. */
const TURN_ERROR: number = 8 * Number.EPSILON;

/** Share of a tolerance that the rounding of the turns may take. */
const TURN_SHARE: number = 1 / 1024;

/** Minimum unrolled piece count before compressing a constant-period wave via `repeats`. */
const COMPRESS_PIECES: number = 1024;

/**
 * Share by which a period changes over a piece below which its passes are summed and not taken from a logarithm. Both
 * are exact to rounding there, so it chooses the way and changes no answer.
 */
const STEADY: number = 1e-12;

/** A period that is no longer above 0. */
interface IStopped {
  readonly second: number;
  readonly period: number;
}

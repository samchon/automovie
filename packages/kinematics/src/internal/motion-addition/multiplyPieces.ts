import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { atJoinedKnot } from "./atJoinedKnot";
import { countCubics } from "./countCubics";
import { joinKnots } from "./joinKnots";
import { scalarPieces } from "./scalarPieces";
import { unrollPieces } from "./unrollPieces";

/**
 * Multiply two curves of one number that cover the same seconds.
 *
 * Where the product is no more than a cubic it is exact. Elsewhere cubics take its value and its
 * rate at their ends. Their number follows from the fourth derivative of the product, which the
 * rule of Leibniz bounds by those of both factors.
 *
 * @returns The product, or the number of pieces where it takes more than a curve may have.
 */
export function multiplyPieces(
  rawA: IAutoMovieStagedCurve,
  rawB: IAutoMovieStagedCurve,
  tolerance: number,
): IAutoMovieStagedCurve | number {
  const isConstant = (curve: IAutoMovieStagedCurve): boolean =>
    curve.repeats === undefined &&
    curve.times.length === 2 &&
    curve.coefficients[1] === 0 &&
    curve.coefficients[2] === 0 &&
    curve.coefficients[3] === 0;
  if (rawA.repeats !== undefined && isConstant(rawB)) {
    const scale: number = rawB.coefficients[0]!;
    return {
      ...rawA,
      coefficients: rawA.coefficients.map((v) => v * scale),
      repeats: {
        count: rawA.repeats.count,
        rise: rawA.repeats.rise.map((v) => v * scale),
      },
    };
  }
  if (rawB.repeats !== undefined && isConstant(rawA)) {
    const scale: number = rawA.coefficients[0]!;
    return {
      ...rawB,
      coefficients: rawB.coefficients.map((v) => v * scale),
      repeats: {
        count: rawB.repeats.count,
        rise: rawB.repeats.rise.map((v) => v * scale),
      },
    };
  }
  if (
    rawA.repeats === undefined &&
    isConstant(rawB) &&
    rawB.times[0] === rawA.times[0] &&
    rawB.times[1] === rawA.times[rawA.times.length -
    1]
  ) {
    const scale: number = rawB.coefficients[0]!;
    if (scale === 1) return rawA;
    const scaled: Float64Array = new Float64Array(rawA.coefficients.length);
    for (let i: number = 0; i < scaled.length; ++i)
      scaled[i] = rawA.coefficients[i]! * scale;
    return { ...rawA, coefficients: scaled };
  }
  if (
    rawB.repeats === undefined &&
    isConstant(rawA) &&
    rawA.times[0] === rawB.times[0] &&
    rawA.times[1] === rawB.times[rawB.times.length -
    1]
  ) {
    const scale: number = rawA.coefficients[0]!;
    if (scale === 1) return rawB;
    const scaled: Float64Array = new Float64Array(rawB.coefficients.length);
    for (let i: number = 0; i < scaled.length; ++i)
      scaled[i] = rawB.coefficients[i]! * scale;
    return { ...rawB, coefficients: scaled };
  }
  // Refuse repeated curves whose expanded piece count already exceeds `MOST_PIECES` before unrolling.
  const expandedCount = (curve: IAutoMovieStagedCurve): number =>
    (curve.times.length - 1) * (curve.repeats?.count ?? 1);
  const lowerBoundPieces: number = Math.max(
    expandedCount(rawA),
    expandedCount(rawB),
  );
  if (lowerBoundPieces > MOST_PIECES) return lowerBoundPieces;
  const a: IAutoMovieStagedCurve = unrollPieces(rawA);
  const b: IAutoMovieStagedCurve = unrollPieces(rawB);
  const { cubicRange, cubicRate, cubicValue, restartCubicPiece, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const knots: Float64Array = joinKnots(
    [a.times, b.times],
    [a.times[0]!, a.times[a.times.length - 1]!],
  );
  if (knots.length - 1 > MOST_PIECES) return knots.length - 1;
  const initialPieces: number = Math.max(1, knots.length - 1);
  let outTimes: Float64Array = new Float64Array(initialPieces + 1);
  let outCoeffs: Float64Array = new Float64Array(4 * initialPieces);
  outTimes[0] = knots[0]!;
  let writtenPieces: number = 0;
  const left: Float64Array = new Float64Array(4);
  const right: Float64Array = new Float64Array(4);
  let atLeft: number = 0;
  let atRight: number = 0;
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const begin: number = knots[piece]!;
    const end: number = knots[piece + 1]!;
    const seconds: number = end - begin;
    while (
      atLeft < a.times.length - 2 &&
      atJoinedKnot(a.times[atLeft + 1]!, begin, end)
    )
      ++atLeft;
    while (
      atRight < b.times.length - 2 &&
      atJoinedKnot(b.times[atRight + 1]!, begin, end)
    )
      ++atRight;
    restartCubicPiece(
      left,
      0,
      a.coefficients,
      4 * atLeft,
      begin - a.times[atLeft]!,
    );
    restartCubicPiece(
      right,
      0,
      b.coefficients,
      4 * atRight,
      begin - b.times[atRight]!,
    );
    if (degreeOf(left) + degreeOf(right) <= 3) {
      if (writtenPieces + 1 > MOST_PIECES) return writtenPieces + 1;
      ensureCapacity(writtenPieces + 1);
      const base: number = 4 * writtenPieces;
      for (let power: number = 0; power < 4; ++power) {
        let sum: number = 0;
        for (let one: number = 0; one <= power; ++one)
          sum += left[one]! * right[power - one]!;
        outCoeffs[base + power] = sum;
      }
      ++writtenPieces;
      outTimes[writtenPieces] = end;
      continue;
    }
    const fourth: number = 4 * greatest(left, 1, seconds) * 6 * Math.abs(right[3]!)
      + 6 * greatest(left, 2, seconds) * greatest(right, 2, seconds)
      + 4 * 6 * Math.abs(left[3]!) * greatest(right, 1, seconds);
    const count: number = countCubics(seconds, fourth, tolerance);
    if (writtenPieces + count > MOST_PIECES) return writtenPieces + count;
    ensureCapacity(writtenPieces + count);
    let f: number = cubicValue(left, 0, 0);
    let g: number = cubicValue(right, 0, 0);
    let value: number = f * g;
    let rate: number = cubicRate(left, 0, 0) * g + f * cubicRate(right, 0, 0);
    for (let step: number = 1; step <= count; ++step) {
      const u: number = (seconds * step) / count;
      const before: number = (seconds * (step - 1)) / count;
      f = cubicValue(left, 0, u);
      g = cubicValue(right, 0, u);
      const nextValue: number = f * g;
      const nextRate: number = cubicRate(left, 0, u) * g +
        f * cubicRate(right, 0, u);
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
    while (nextPieces < neededPieces) nextPieces *= 2;
    const nextTimes: Float64Array = new Float64Array(nextPieces + 1);
    const nextCoeffs: Float64Array = new Float64Array(4 * nextPieces);
    nextTimes.set(outTimes.subarray(0, writtenPieces + 1));
    nextCoeffs.set(outCoeffs.subarray(0, 4 * writtenPieces));
    outTimes = nextTimes;
    outCoeffs = nextCoeffs;
  }

  function greatest(of: Float64Array, order: 1 | 2, seconds: number): number {
    const range = cubicRange(of, 0, 0, seconds, order);
    return Math.max(-range.least, range.greatest);
  }

  function degreeOf(of: Float64Array): number {
    let degree: number = 3;
    while (degree > 0 && of[degree] === 0) --degree;
    return degree;
  }
}

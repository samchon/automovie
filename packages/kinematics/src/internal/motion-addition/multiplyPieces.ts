import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { countPieces } from "./countPieces";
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
  const a: IAutoMovieStagedCurve = unrollPieces(rawA);
  const b: IAutoMovieStagedCurve = unrollPieces(rawB);
  const { cubicRange, cubicRate, cubicValue, restartCubicPiece, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const knots: readonly number[] = joinKnots(
    [a.times, b.times],
    [a.times[0]!, a.times[a.times.length - 1]!],
  );
  const times: number[] = [knots[0]!];
  const coefficients: number[] = [];
  const [left, right, cubic]: readonly Float64Array[] = [
    new Float64Array(4),
    new Float64Array(4),
    new Float64Array(4),
  ];
  let [atLeft, atRight]: [number, number] = [0, 0];
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const [begin, end]: readonly number[] = [knots[piece]!, knots[piece + 1]!];
    const seconds: number = end! - begin!;
    const middle: number = (begin! + end!) / 2;
    while (atLeft < a.times.length - 2 && a.times[atLeft +
      1]! <= middle)
      ++atLeft;
    while (atRight < b.times.length - 2 && b.times[atRight +
      1]! <= middle)
      ++atRight;
    restartCubicPiece(
      left!,
      0,
      a.coefficients,
      4 * atLeft,
      begin! - a.times[atLeft]!,
    );
    restartCubicPiece(
      right!,
      0,
      b.coefficients,
      4 * atRight,
      begin! - b.times[atRight]!,
    );
    if (degreeOf(left!) + degreeOf(right!) <= 3) {
      for (let power: number = 0; power < 4; ++power) {
        let sum: number = 0;
        for (let one: number = 0; one <= power; ++one)
          sum += left![one]! * right![power -
          one]!;
        coefficients.push(sum);
      }
      times.push(end!);
      continue;
    }
    const fourth: number = 4 * greatest(left!, 1, seconds) * 6 * Math.abs(right![3]!)
      + 6 * greatest(left!, 2, seconds) * greatest(right!, 2, seconds)
      + 4 * 6 * Math.abs(left![3]!) * greatest(right!, 1, seconds);
    const count: number = countPieces(seconds, fourth, tolerance);
    if (times.length + count > MOST_PIECES) return times.length + count;
    let [value, rate]: readonly [number, number] = product(0);
    for (let step: number = 1; step <= count; ++step) {
      const [u, before]: readonly [number, number] = [
        (seconds * step) / count,
        (seconds * (step - 1)) / count,
      ];
      const next: readonly [number, number] = product(u);
      writeCubicPiece(cubic!, 0, u - before, value, rate, next[0], next[1]);
      coefficients.push(...cubic!);
      times.push(step === count ? end! : begin! + u);
      [value, rate] = next;
    }
  }
  return scalarPieces(times, coefficients);

  function product(u: number): readonly [value: number, rate: number] {
    const [f, g]: readonly [number, number] = [
      cubicValue(left!, 0, u),
      cubicValue(right!, 0, u),
    ];
    return [f * g, cubicRate(left!, 0, u) * g + f * cubicRate(right!, 0, u)];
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

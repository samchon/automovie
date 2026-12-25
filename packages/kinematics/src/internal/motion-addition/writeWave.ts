import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingAdditionWave,
} from "@automovie/interface";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";
import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { countPieces } from "./countPieces";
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
 * @param periods Seconds of a period over the seconds that are asked.
 * @returns The wave, the number of pieces where it takes more than a curve may have, or where
 *   the period stops.
 */
export function writeWave(
  sines: readonly IAutoMovieStagingAdditionWave.ISine[],
  periods: IAutoMovieStagedCurve,
  tolerance: number,
): IAutoMovieStagedCurve | number | IStopped {
  const { cubicRange, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const whole: number = 2 * Math.PI;
  const times: number[] = [periods.times[0]!];
  const coefficients: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  let phase: number = 0;
  for (let piece: number = 0; piece < periods.times.length - 1; ++piece) {
    const [begin, end]: readonly [number, number] = [
      periods.times[piece]!,
      periods.times[piece + 1]!,
    ];
    const seconds: number = end - begin;
    const least = cubicRange(periods.coefficients, 4 * piece, 0, seconds);
    if (least.least <= 0)
      return { second: begin + least.leastAt, period: least.least };
    const [first, second, third]: readonly [number, number, number] = [
      greatest(piece, seconds, 1),
      greatest(piece, seconds, 2),
      6 * Math.abs(periods.coefficients[4 * piece + 3]!),
    ];
    const fourth: number = sines.reduce(
      (sum, { amplitude }, index) => sum + Math.abs(amplitude) * bend((whole * (index + 1)) / least.least, first / least.least, second / least.least, third / least.least),
      0,
    );
    // When a single constant-period span covers an exact whole number of periods (>= 2),
    // emit one period and encode the rest via `repeats`.
    if (periods.times.length === 2 && first === 0) {
      const period: number = periods.coefficients[0]!;
      const cycles: number = seconds / period;
      const wholeCycles: number = Math.round(cycles);
      if (wholeCycles >= 2 && Math.abs(cycles - wholeCycles) <= 1e-9) {
        const countOne: number = countPieces(period, fourth, tolerance);
        if (times.length + countOne > MOST_PIECES) return times.length + countOne;
        let [value, rate]: readonly [number, number] = read(0, period);
        for (let step: number = 1; step <= countOne; ++step) {
          const [u, before]: readonly [number, number] = [
            (period * step) / countOne,
            (period * (step - 1)) / countOne,
          ];
          const next: readonly [number, number] = read(u / period, period);
          writeCubicPiece(cubic, 0, u - before, value, rate, next[0], next[1]);
          coefficients.push(...cubic);
          times.push(step === countOne ? begin + period : begin + u);
          [value, rate] = next;
        }
        return {
          ...scalarPieces(times, coefficients),
          repeats: { count: wholeCycles, rise: Float64Array.of(0) },
        };
      }
    }
    const count: number = Math.max(
      countPieces(seconds, fourth, tolerance),
      Math.ceil((seconds * first) / least.least),
    );
    if (times.length + count > MOST_PIECES) return times.length + count;
    let [value, rate]: readonly [number, number] = read(
      phase,
      cubicValue(periods.coefficients, 4 * piece, 0),
    );
    const from: number = phase;
    for (let step: number = 1; step <= count; ++step) {
      const [u, before]: readonly [number, number] = [
        (seconds * step) / count,
        (seconds * (step - 1)) / count,
      ];
      phase =
        first === 0 ? from + u / periods.coefficients[4 * piece]! : phase + passes(piece, before, u);
      const next: readonly [number, number] = read(
        phase,
        cubicValue(periods.coefficients, 4 * piece, u),
      );
      writeCubicPiece(cubic, 0, u - before, value, rate, next[0], next[1]);
      coefficients.push(...cubic);
      times.push(step === count ? end : begin + u);
      [value, rate] = next;
    }
  }
  return scalarPieces(times, coefficients);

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
    return half *
      GAUSS_LEGENDRE_10.reduce((sum, [node, weight]) => sum + weight / cubicValue(periods.coefficients, 4 * piece, from + half + half * node), 0);
  }

  function read(
    at: number,
    period: number,
  ): readonly [value: number, rate: number] {
    let [value, rate]: [number, number] = [0, 0];
    for (const [index, { amplitude, phase: ahead }] of sines.entries()) {
      const share: number = (index + 1) * at + ahead;
      const angle: number = whole * (share - Math.floor(share));
      value += amplitude * AutoMovieGeometryMath.sin(angle);
      rate +=
        ((amplitude *
        whole *
        (index +
        1)) /
        period) * AutoMovieGeometryMath.cos(angle);
    }
    return [value, rate];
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

/** A period that is no longer above 0. */
interface IStopped {
  readonly second: number;
  readonly period: number;
}

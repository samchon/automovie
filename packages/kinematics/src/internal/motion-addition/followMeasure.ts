import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigFactor,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicLevels } from "../least-work/cubicLevels";
import { scalarPieces } from "./scalarPieces";
import { spanPieces } from "./spanPieces";
import { unrollPieces } from "./unrollPieces";

/**
 * Read a table over a measured curve: linear between its rows and constant beyond them.
 *
 * Between two crossings of a row the answer is the measured cubic times a number and shifted,
 * so it is exact. At a crossing its rate jumps as the table states.
 *
 * @param rows The table, its measured values rising.
 */
export function followMeasure(
  values: IAutoMovieStagedCurve,
  rows: readonly IAutoMovieRigFactor[],
  begin: number,
  end: number,
): IAutoMovieStagedCurve {
  const { cubicValue, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const { times, coefficients } = unrollPieces(spanPieces(values, begin, end));
  const knots: number[] = [begin];
  const cubics: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const seconds: number = times[piece + 1]! - times[piece]!;
    const read = (u: number): number => cubicValue(coefficients, 4 * piece, u);
    const cuts: number[] = [0];
    const crossings: readonly number[] = rows
      .flatMap(({ at }) => cubicLevels(coefficients, seconds, at, 4 * piece))
      .sort((a, b) => a - b);
    // Proximity in time says nothing about the factor between rows.
    // Keep every distinct crossing representable on the staging clock.
    const start = times[piece]!;
    for (const crossing of crossings) {
      const at = start + crossing;
      if (start + cuts.at(-1)! < at && at < times[piece + 1]!)
        cuts.push(at - start);
    }
    cuts.push(seconds);
    for (let part: number = 0; part < cuts.length - 1; ++part) {
      const [from, to]: readonly [number, number] = [
        cuts[part]!,
        cuts[part + 1]!,
      ];
      const measured: number = read((from + to) / 2);
      const next: number = rows.findIndex(({ at }) => at > measured);
      const [low, high] = [
        rows[(next === -1 ? rows.length : next) - 1],
        next === -1 ? undefined : rows[next],
      ];
      const slope: number = low && high
        ? (high.factor - low.factor) / (high.at - low.at)
        : 0;
      restartCubicPiece(cubic, 0, coefficients, 4 * piece, from);
      const known: IAutoMovieRigFactor = (low ?? high)!;
      cubics.push(
        slope === 0
          ? known.factor
          : known.factor + slope * (cubic[0]! - known.at),
        slope * cubic[1]!,
        slope * cubic[2]!,
        slope * cubic[3]!,
      );
      knots.push(
        part === cuts.length - 2 ? times[piece + 1]! : times[piece]! + to,
      );
    }
  }
  return scalarPieces(knots, cubics);
}

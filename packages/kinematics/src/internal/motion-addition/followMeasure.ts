import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieRigFactor,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { NEAREST } from "./NEAREST";
import { scalarPieces } from "./scalarPieces";
import { spanPieces } from "./spanPieces";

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
  const { cubicTurns, cubicValue, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const { times, coefficients } = spanPieces(values, begin, end);
  const knots: number[] = [begin];
  const cubics: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const seconds: number = times[piece + 1]! - times[piece]!;
    const read = (u: number): number => cubicValue(coefficients, 4 * piece, u);
    const stations: readonly number[] = [
      0,
      ...cubicTurns(coefficients, 4 * piece, 0, seconds),
      seconds,
    ];
    const cuts: number[] = [0];
    const crossings: readonly number[] = stations.slice(1).flatMap((
      high,
      index,
    ) => rows.flatMap((
      { at },
    ) => {
      const low: number = stations[index]!;
      return (read(low) - at) * (read(high) - at) < 0 ? [AutoMovieGeometryMath.bracketedRoot((
        u,
      ) => read(u) - at, low, high, NEAREST)] : [];
    })).sort((a, b) => a - b);
    for (const crossing of crossings)
      if (
      crossing - cuts.at(-1)! > NEAREST &&
      seconds - crossing > NEAREST
    )
      cuts.push(crossing);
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

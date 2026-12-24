import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { cubicLevels } from "./cubicLevels";
import { curveKnots } from "./curveKnots";
import { curveStretch } from "./curveStretch";
import { restartCubic } from "./restartCubic";
import { roundCorners } from "./roundCorners";
import { sumCubics } from "./sumCubics";
import { tableLine } from "./tableLine";

/**
 * Lay a coordinate as a table of another one, linear between its rows.
 *
 * Between two rows it is a line of a cubic, and so a cubic itself. Where the other one
 * passes a row its rate would jump, and that corner is rounded within the tolerance.
 *
 * @param rows Value of the other one and of the follower in turn.
 */
export function followTable(
  leader: IAutoMovieStagedCurve,
  rows: Float64Array,
  tolerance: number,
): IAutoMovieStagedCurve {
  const seconds: readonly number[] = curveKnots(leader);
  const times: number[] = [];
  const coefficients: number[] = [];
  for (let piece: number = 1; piece < seconds.length; ++piece) {
    const [start, end]: readonly [number, number] = [
      seconds[piece - 1]!,
      seconds[piece]!,
    ];
    const own: Float64Array = curveStretch(leader, {
      start,
      end,
    })!.coefficients;
    const passed: number[] = [];
    for (let row: number = 0; row < rows.length; row += 2)
      passed.push(...cubicLevels(own, end - start, rows[row]!));
    const cuts: number[] = [0];
    for (const second of passed.sort((a: number, b: number): number => a - b))
      if (second - cuts.at(-1)! > SHORTEST && end - start - second > SHORTEST)
        cuts.push(second);
    cuts.push(end - start);
    for (let index: number = 1; index < cuts.length; ++index) {
      const [from, to]: readonly [number, number] = [
        cuts[index - 1]!,
        cuts[index]!,
      ];
      const { base, rise } = tableLine(
        rows,
        2,
        1,
        AutoMovieGeometryCubicPieceOperations.cubicValue(
          own,
          0,
          (from + to) / 2,
        ),
      );
      times.push(start + from);
      coefficients.push(...restartCubic(sumCubics([own], [rise], base), from));
    }
  }
  return roundCorners(
    {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(...times, seconds.at(-1)!),
      coefficients: Float64Array.from(coefficients),
    },
    tolerance,
  );
}

/** Seconds below which two passages of a row are one. */
const SHORTEST: number = 1e-9;

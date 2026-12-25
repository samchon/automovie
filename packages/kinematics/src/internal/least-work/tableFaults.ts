import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { cubicFaults } from "./cubicFaults";
import { cubicLevels } from "./cubicLevels";
import { restartCubic } from "./restartCubic";
import { sumCubics } from "./sumCubics";
import { tableLine } from "./tableLine";

/**
 * Compare a coordinate with a table over another one, linear between its rows.
 *
 * The time is cut where the other one passes a row. Between two rows the table is a line,
 * so the difference is one cubic and its test is exact. Beyond its rows a table keeps the
 * value of its nearest one.
 *
 * @param stretch The coordinate and then the other one.
 * @param rows Rows of `width` numbers, the other one's value first and rising.
 * @param column Which number of a row the coordinate is compared with.
 * @param bounds Bounds of the coordinate less the value of the table.
 */
export function tableFaults(
  { start, seconds, curves: [own, other] }: IJointStretch,
  rows: Float64Array,
  width: number,
  column: number,
  bounds: ICubicBounds,
): IFault[] {
  const count: number = rows.length / width;
  const cuts: number[] = [0, seconds];
  for (let row: number = 0; row < count; ++row)
    cuts.push(...cubicLevels(other!, seconds, rows[row * width]!));
  cuts.sort((a: number, b: number): number => a - b);
  const faults: IFault[] = [];
  for (let index: number = 1; index < cuts.length; ++index) {
    const [from, to]: readonly [number, number] = [
      cuts[index - 1]!,
      cuts[index]!,
    ];
    if (from === to && seconds > 0) continue;
    const { base, rise } = tableLine(
      rows,
      width,
      column,
      AutoMovieGeometryCubicPieceOperations.cubicValue(
        other!,
        0,
        (from + to) / 2,
      ),
    );
    const line: Float64Array = sumCubics([own!, other!], [1, -rise], -base);
    faults.push(
      ...cubicFaults(restartCubic(line, from), start + from, to - from, bounds),
    );
    if (seconds === 0) break;
  }
  return faults;
}

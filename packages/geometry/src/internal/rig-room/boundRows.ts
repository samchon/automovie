import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { readRows } from "./readRows";

/** Bound the value of a table of two columns over an interval of its argument. */
export function boundRows(
  table: IAutoMovieResolvedRig.IRows,
  { least, most }: IAutoMovieRigRange,
): IRowBounds {
  const { rows, repeats } = table;
  const last: number = rows.length - 2;
  const round: number = rows[last]! - rows[0]!;
  if (repeats && !(most - least < Infinity)) return boundEndless();
  const startRow = readRows(table, least);
  let minVal: number = startRow.value;
  let maxVal: number = startRow.value;
  let prevVal: number = startRow.value;
  let way: number = 0;
  let steepest: number = least === most ? 0 : Math.abs(startRow.growing);
  const from: number = repeats ? Math.floor((least - rows[0]!) / round) : 0;
  const to: number = repeats ? Math.floor((most - rows[0]!) / round) : 0;
  const rowLimit: number = repeats ? last : last + 2;
  for (let turn: number = from; turn <= to; ++turn)
    // The last row of a round is the first one of the next.
    for (let row: number = 0; row < rowLimit; row += 2) {
      const at: number = rows[row]! + turn * round;
      if (!(at > least && at < most)) continue;
      const { value, growing } = readRows(table, at);
      if (value < minVal) minVal = value;
      if (value > maxVal) maxVal = value;
      way += Math.abs(value - prevVal);
      prevVal = value;
      const absGrowing: number = Math.abs(growing);
      if (absGrowing > steepest) steepest = absGrowing;
    }
  const endVal: number = readRows(table, most).value;
  if (endVal < minVal) minVal = endVal;
  if (endVal > maxVal) maxVal = endVal;
  way += Math.abs(endVal - prevVal);
  return {
    least: minVal,
    most: maxVal,
    way,
    steepest,
  };

  /** Bound an interval without an end. The round at the end that it has decides what it reaches there. */
  function boundEndless(): IRowBounds {
    const gain: number = rows[last + 1]! - rows[1]!;
    const near = (from: number): IRowBounds =>
      boundRows(table, { least: from, most: from + round });
    const whole: IRowBounds = near(rows[0]!);
    const low: number = gain < 0 ? most : least;
    const high: number = gain < 0 ? least : most;
    const outer = (end: number): IRowBounds | null => Math.abs(end) === Infinity
      ? null
      : near(end === least ? end : end - round);
    return {
      least: gain === 0 ? whole.least : (outer(low)?.least ?? -Infinity),
      most: gain === 0 ? whole.most : (outer(high)?.most ?? Infinity),
      way: whole.way === 0 ? 0 : Infinity,
      steepest: whole.steepest,
    };
  }
}

/** What a table of two columns gives while its argument lies in an interval. */
interface IRowBounds extends IAutoMovieRigRange {
  /** Length of the way of the value while the argument goes once through. */
  readonly way: number;

  /** Size of the steepest slope on that way. */
  readonly steepest: number;
}

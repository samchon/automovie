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
  const passed: number[] = [readRows(table, least).value];
  let steepest: number = least === most
    ? 0
    : Math.abs(readRows(table, least).growing);
  const [from, to]: readonly [number, number] = repeats
    ? [
        Math.floor((least - rows[0]!) / round),
        Math.floor((most - rows[0]!) / round),
      ]
    : [0, 0];
  for (let turn: number = from; turn <= to; ++turn)
    // The last row of a round is the first one of the next.
    for (let row: number = 0; row < (repeats ? last : last + 2); row += 2) {
      const at: number = rows[row]! + turn * round;
      if (!(at > least && at < most)) continue;
      const { value, growing } = readRows(table, at);
      passed.push(value);
      steepest = Math.max(steepest, Math.abs(growing));
    }
  passed.push(readRows(table, most).value);
  return {
    least: Math.min(...passed),
    most: Math.max(...passed),
    way: passed.reduce(
      (sum, value, index) => (index === 0
        ? sum
        : sum + Math.abs(value - passed[index - 1]!)),
      0,
    ),
    steepest,
  };

  /** Bound an interval without an end. The round at the end that it has decides what it reaches there. */
  function boundEndless(): IRowBounds {
    const gain: number = rows[last + 1]! - rows[1]!;
    const near = (from: number): IRowBounds =>
      boundRows(table, { least: from, most: from + round });
    const whole: IRowBounds = near(rows[0]!);
    const [low, high]: readonly [number, number] = gain < 0
      ? [most, least]
      : [least, most];
    const outer = (end: number): IRowBounds | null => Math.abs(end) === Infinity
      ? null
      : near(end === least ? end : end - round);
    return {
      least: gain === 0 ? whole.least : outer(low)?.least ?? -Infinity,
      most: gain === 0 ? whole.most : outer(high)?.most ?? Infinity,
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

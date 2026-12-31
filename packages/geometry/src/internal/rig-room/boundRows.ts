import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { firstRigRowAbove } from "./firstRigRowAbove";
import { readRigRow } from "./readRigRow";
import { readRows } from "./readRows";
import { rigRowTurn } from "./rigRowTurn";

/** Bound the value of a table of two columns over an interval of its argument. */
export function boundRows(
  table: IAutoMovieResolvedRig.IRows,
  { least, most }: IAutoMovieRigRange,
): IRowBounds {
  const { rows, repeats } = table;
  const last: number = rows.length - 2;
  if (repeats && (!Number.isFinite(least) || !Number.isFinite(most)))
    return boundEndless();
  const startRow = readRows(table, least);
  let minVal: number = startRow.value;
  let maxVal: number = startRow.value;
  let prevVal: number = startRow.value;
  let way: number = 0;
  let steepest: number = least === most ? 0 : Math.abs(startRow.growing);
  const gain = rows[last + 1]! - rows[1]!;
  if (!repeats) scan(0, least, most);
  else if (least !== most) {
    const from = rigRowTurn(rows, least);
    const to = rigRowTurn(rows, most);
    if (from.rounds === to.rounds && Number.isFinite(from.rounds))
      scan(from.shift, from.own, to.own);
    else {
      // Only the first and last turns are partial. Every complete turn
      // translates the same extrema and contributes the same variation.
      scan(from.shift, from.own, rows[last]!);
      visit(rows[last + 1]! + from.shift);
      const full = Number.isFinite(to.rounds - from.rounds)
        ? to.rounds - from.rounds - 1
        : Infinity;
      if (full > 0) {
        const whole = boundRows({ rows, repeats: false }, { least: rows[0]!, most: rows[last]! });
        const a = from.shift + gain;
        const b = to.shift - gain;
        minVal = Math.min(minVal, whole.least + Math.min(a, b));
        maxVal = Math.max(maxVal, whole.most + Math.max(a, b));
        if (whole.way !== 0) way += full * whole.way;
        steepest = Math.max(steepest, whole.steepest);
        prevVal = rows[1]! + to.shift;
      }
      if (to.own > rows[0]!) {
        steepest = Math.max(steepest, Math.abs(readRigRow(rows, 2, rows[0]!, 1, 1).growing));
        scan(to.shift, rows[0]!, to.own);
      }
    }
  }
  function visit(value: number): void {
    minVal = Math.min(minVal, value);
    maxVal = Math.max(maxVal, value);
    way += Math.abs(value - prevVal);
    prevVal = value;
  }
  function scan(shift: number, low: number, high: number): void {
    for (let i = firstRigRowAbove(rows, 2, low); i * 2 <= last && rows[2 * i]! < high; ++i) {
      const row = readRigRow(rows, 2, rows[2 * i]!, 1, i + 1);
      visit(row.value + shift);
      steepest = Math.max(steepest, Math.abs(row.growing));
    }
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
    const whole = boundRows({ rows, repeats: false }, { least: rows[0]!, most: rows[last]! });
    const low: number = gain < 0 ? most : least;
    const high: number = gain < 0 ? least : most;
    function outer(end: number): IRowBounds | null {
      if (!Number.isFinite(end)) return null;
      // Adding one period to the actual endpoint may overflow or round
      // back to that endpoint. Evaluate the two parts in the base turn.
      const { own, shift } = rigRowTurn(rows, end);
      const base = { rows, repeats: false };
      const head = boundRows(base, { least: rows[0]!, most: own });
      const tail = boundRows(base, { least: own, most: rows[last]! });
      const headShift = end === least ? shift + gain : shift;
      const tailShift = end === least ? shift : shift - gain;
      return {
        least: Math.min(head.least + headShift, tail.least + tailShift),
        most: Math.max(head.most + headShift, tail.most + tailShift),
        way: whole.way,
        steepest: whole.steepest,
      };
    }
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

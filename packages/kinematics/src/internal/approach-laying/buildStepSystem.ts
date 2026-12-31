import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { ICurveTerm } from "./ICurveTerm";
import type { ITrack } from "./ITrack";
import { sumTerms } from "./sumTerms";

/**
 * Form the equations for the sizes and rates of overlapping steps, in target order.
 * Each column is zero before it begins and constant after its last piece. Its last
 * difference therefore belongs to the first target at or after that end. A rate at
 * that target is read from the left. Keep dense storage when most columns overlap.
 *
 * @param work Charged the entries before the rows are made, and before each column the targets at which it is read.
 */
export function buildStepSystem(
  targets: readonly ITrack.ITarget[],
  columns: readonly { readonly k: number; readonly parts: readonly ICurveTerm[] }[],
  begins: readonly number[],
  ways: readonly Float64Array[],
  asked: readonly (Float64Array | null)[],
  work?: IAutoMovieWorkObserver,
) {
  const right: Float64Array[] = [];
  const index = targets.map(({ second }, k) => {
    const row = right.length;
    right.push(ways[k]!.slice());
    const rate = asked[k];
    if (rate) right.push(rate.map((value) => value * (second - begins[k]!)));
    return row;
  });
  let reach = 0;
  const ranges = columns.map(({ k, parts }, column) => {
    let first = k;
    let last = k;
    for (const { times } of parts) {
      while (first > 0 && targets[first - 1]!.second > times[0]!) --first;
      while (last + 1 < targets.length && targets[last]!.second < times.at(-1)!)
        ++last;
    }
    reach = Math.max(reach, column - index[first]!, index[last]! + (asked[last] ? 1 : 0) - column);
    return { first, last };
  });
  const width = Math.min(columns.length, 3 * reach + 1);
  work?.debit("operations", right.length * width);
  const rows: number[][] = Array.from({ length: right.length }, () =>
    new Array<number>(width).fill(0),
  );
  for (const [column, { parts }] of columns.entries()) {
    const { first, last } = ranges[column]!;
    work?.debit("operations", (last - first + 1) * parts.length);
    const at = column % width;
    let before = 0;
    for (let k = first; k <= last; ++k) {
      const second = targets[k]!.second;
      const { values, rates } = sumTerms(parts, 1, second, "left");
      const row = index[k]!;
      rows[row]![at] = values[0]! - before;
      before = values[0]!;
      if (asked[k]) rows[row + 1]![at] = rates[0]! * (second - begins[k]!);
    }
  }
  return {
    rows,
    right,
    index,
    band: width < columns.length ? reach : undefined,
  };
}

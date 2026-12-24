import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { spanRows } from "./spanRows";

/**
 * Bound one term of a sum while its coordinates lie in their ranges.
 *
 * @param factor Factor of the term.
 * @param of Range of its coordinate.
 * @param table What it reads there, `null` for the value itself.
 * @param times Range of the coordinate that multiplies it, if any does.
 */
export function spanTerm(
  factor: number,
  of: IAutoMovieRigRange,
  table: IAutoMovieResolvedRig.IRows | null,
  times: IAutoMovieRigRange | undefined,
): IAutoMovieRigRange {
  const read: IAutoMovieRigRange = table === null ? of : spanRows(table, of);
  const products: readonly number[] = [read.least, read.most].flatMap(
    (one: number): readonly number[] =>
      (times === undefined ? [1] : [times.least, times.most]).map(
        // Nothing times what has no end is nothing.
        (other: number): number =>
          one === 0 || other === 0 ? 0 : factor * one * other,
      ),
  );
  return { least: Math.min(...products), most: Math.max(...products) };
}

import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCouplingSum,
} from "@automovie/interface";

/**
 * Write a sum with the numbers of its coordinates, as if it always binds.
 *
 * @param counted What each term counts, in the order of the terms. A share gives one entry for
 *   each of its parts.
 * @param holds Number of the coordinate that the sum bears, or `null` where it states none.
 */
export function writeRigSum(
  { terms, range }: IAutoMovieRigCouplingSum,
  counted: readonly writeRigSum.ICounted[],
  holds: number | null,
): IAutoMovieResolvedRig.ISum {
  const tables: readonly (IAutoMovieResolvedRig.IRows | null)[] = terms.map(
    ({ table }) =>
      table
        ? {
            rows: Float64Array.from(
              table.rows.flatMap(({ at, value }): readonly number[] => [
                at,
                value,
              ]),
            ),
            repeats: table.repeats ?? false,
          }
        : null,
  );
  return {
    type: "sum",
    coordinates: Int32Array.from(counted, ({ number }) => number),
    factors: Float64Array.from(counted, ({ term }) => terms[term]!.factor),
    ...(counted.some(({ term }) => tables[term]) && {
      tables: counted.map(({ term }) => tables[term] ?? null),
    }),
    ...(counted.some(({ times }) => times >= 0) && {
      times: Int32Array.from(counted, ({ times }) => times),
    }),
    least: range.least,
    most: range.most,
    ...(holds !== null && { holds }),
  };
}
export namespace writeRigSum {
  /** One coordinate that counts in a sum. */
  export interface ICounted {
    /** Its number. */
    readonly number: number;

    /** Number of the term that names it. */
    readonly term: number;

    /** Number of the coordinate that multiplies it, -1 for none. */
    readonly times: number;
  }
}

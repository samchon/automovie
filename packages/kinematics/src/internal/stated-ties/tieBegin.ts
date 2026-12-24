import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * The second from which a stated tie has to be followed: its own begin, or that of a relation
 * whose turns it counts, where that comes first.
 */
export function tieBegin(
  { statements }: Pick<IAutoMovieResolvedStaging, "statements">,
  seconds: Float64Array,
  number: number,
): number {
  const { from, statements: named } = statements[number]!;
  return [...named].reduce(
    (first: number, one: number): number => {
      const begin: number = seconds[statements[one]!.from] ?? Infinity;
      return begin < first ? begin : first;
    },
    seconds[from]!,
  );
}

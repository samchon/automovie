import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IActiveSet } from "./IActiveSet";

/**
 * List what holds at each second at which something begins or ends, and between these, in
 * order of time and without a gap.
 *
 * At a second also those hold that end or begin there. Each statement is entered once into the sets from
 * its begin to its end, so the work is that of writing the answer.
 *
 * @param intervals When each statement counts, `null` for one that is left out.
 * @param late Statements that ask for nothing at the second at which they begin.
 * @param numbers Original statement numbers when the intervals belong to one component.
 */
export function activeSets(
  intervals: readonly (IAutoMovieMotionInterval | null)[],
  late: ReadonlySet<number>,
  numbers?: Int32Array,
): readonly IActiveSet[] {
  const bounds: readonly number[] = Array.from(new Set<number>(intervals.flatMap((
    one,
  ): readonly number[] => (one === null ? [] : [one.start, one.end]))))
    .sort((a: number, b: number): number => a - b);
  const places: ReadonlyMap<number, number> = new Map(
    bounds.map((bound, index) => [bound, index]),
  );
  // A bound stands at an even place and the span behind it at the next one.
  const sets: number[][] = Array.from(
    { length: Math.max(0, 2 * bounds.length - 1) },
    () => [],
  );
  intervals.forEach((one, index: number): void => {
    if (one === null) return;
    const statement: number = numbers?.[index] ?? index;
    const last: number = 2 * places.get(one.end)!;
    for (
      let set: number = 2 * places.get(one.start)! + (late.has(statement) ? 1 : 0);
      set <= last;
      ++set
    )
      sets[set]!.push(statement);
  });
  return sets.map(
    (statements, set: number): IActiveSet => ({
      start: bounds[set >> 1]!,
      end: bounds[(set + 1) >> 1]!,
      statements: Int32Array.from(statements),
    }),
  );
}

import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/**
 * Find the one way that all contacts go without a turn: its curve, `null` when all of them
 * rest, and `undefined` when they turn or go different ways.
 *
 * Two curves are the same when their numbers are.
 */
export function findCommonWay(
  contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
): IAutoMovieStagedCurve | null | undefined {
  const ways: readonly (IAutoMovieStagedCurve | null)[] = contacts.map(
    ({ moves }) => moves?.place ?? null,
  );
  const first: IAutoMovieStagedCurve | null = ways[0] ?? null;
  if (contacts.some(({ moves }) => moves?.attitude)) return undefined;
  return ways.every((way) => equal(way, first)) ? first : undefined;
}

function equal(
  one: IAutoMovieStagedCurve | null,
  other: IAutoMovieStagedCurve | null,
): boolean {
  if (!one || !other || one === other) return one === other;
  const same = (a: Float64Array, b: Float64Array): boolean => a.length === b.length &&
    a.every((
    value,
    index,
  ) => value === b[index]);
  return same(one.times, other.times) && same(one.coefficients, other.coefficients) && one.repeats?.count === other.repeats?.count
    && same(one.repeats?.rise ?? new Float64Array(), other.repeats?.rise ?? new Float64Array());
}

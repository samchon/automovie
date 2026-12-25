/**
 * Give seconds that stand in the same order, whatever time lies between them.
 *
 * The asked second is 0, and every other one counts the different seconds until there. So two
 * tempos of one movement have the same numbers, and what reads the order alone answers the same.
 * A moment that never comes keeps its `NaN`.
 */
export function orderSeconds({ second, seconds }: IClock): IClock {
  const all: readonly number[] = [...new Set([second, ...seconds])].filter((
    one,
  ) => !Number.isNaN(one)).sort(
    (a, b) => a - b,
  );
  const now: number = all.indexOf(second);
  return {
    second: 0,
    seconds: seconds.map((one) => (Number.isNaN(one)
      ? one
      : all.indexOf(one) - now)),
  };
}

/** A second and those of some moments. */
interface IClock {
  readonly second: number;
  readonly seconds: Float64Array;
}

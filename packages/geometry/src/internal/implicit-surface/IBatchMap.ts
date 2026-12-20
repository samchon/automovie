/**
 * Map independent samples to results in input order.
 *
 * The default is `items.map(run)`. A custom map may evaluate samples in any
 * order but must store each result at its input index. For bitwise agreement,
 * keep arithmetic in a fixed order, use `AutoMovieGeometryMath.pow` for powers
 * and keep `run` independent of time and randomness.
 */
export interface IBatchMap {
  <T, U>(items: readonly T[], run: (item: T, index: number) => U): U[];
}

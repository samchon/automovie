import * as AutoMovieGeometrySortedSearchOperations from "../../operations/AutoMovieGeometrySortedSearchOperations";
const searchSorted = AutoMovieGeometrySortedSearchOperations.searchSorted;

/**
 * Prepare piecewise-linear interpolation over strictly increasing abscissae,
 * holding the first and last ordinates outside them.
 */
export function prepareInterpolateCoupling(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const last: number = xs.length - 1;
  return (x: number): number => {
    if (x <= xs[0]!) return ys[0]!;
    if (x >= xs[last]!) return ys[last]!;
    const i: number = searchSorted(xs, x, "left");
    if (x === xs[i]) return ys[i]!;
    const u: number = (x - xs[i - 1]!) / (xs[i]! - xs[i - 1]!);
    return ys[i - 1]! + (ys[i]! - ys[i - 1]!) * u;
  };
}

/**
 * Find the least eigenvalue of a tridiagonal matrix by halving an interval.
 *
 * All pivots of the matrix less a number are above 0 exactly when the number is below every
 * eigenvalue.
 *
 * @param beside The entries beside the diagonal, one less than `diagonal`.
 */
export function leastValue(
  diagonal: readonly number[],
  beside: readonly number[],
): ILeastValue {
  const radius = (row: number): number => Math.abs(beside[row - 1] ?? 0) +
    Math.abs(beside[row] ?? 0);
  let below: number = diagonal.reduce(
    (least: number, value: number, row: number): number =>
      Math.min(least, value - radius(row)),
    Infinity,
  );
  let above: number = diagonal.reduce(
    (least: number, value: number): number => Math.min(least, value),
    Infinity,
  );
  while (above - below > WIDTH * Math.max(1, Math.abs(above), Math.abs(below))) {
    const middle: number = (above + below) / 2;
    let pivot: number = 1;
    const under: boolean = diagonal.every((
      value: number,
      row: number,
    ): boolean => {
      pivot = value - middle - (row === 0 ? 0 : (beside[row - 1]! * beside[row - 1]!) / pivot);
      return pivot > 0;
    });
    if (under) below = middle;
    else above = middle;
  }

  const direction: number[] = [1];
  for (let row: number = 0; row < diagonal.length - 1; ++row)
    direction.push((((above + below) / 2 - diagonal[row]!) * direction[row]! - (row === 0 ? 0 : beside[row - 1]! * direction[row - 1]!)) / beside[row]!);
  return {
    value: (above + below) / 2,
    last: Math.abs(direction.at(-1)!) / Math.hypot(...direction),
  };
}

/** Width to which the value is halved. */
const WIDTH: number = 1e-6;

/** The least value of a symmetric matrix that has only a diagonal and its neighbours. */
interface ILeastValue {
  /** The least value. */
  readonly value: number;

  /** Size of the last entry of its unit direction. */
  readonly last: number;
}

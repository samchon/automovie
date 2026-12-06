/*
 * The normal matrix of some columns of a Jacobian.
 */
export function gram(
  J: readonly (readonly number[])[],
  at: readonly number[],
): number[][] {
  return at.map((i: number): number[] =>
    at.map((j: number): number =>
      J.reduce(
        (s: number, row: readonly number[]): number => s + row[i]! * row[j]!,
        0,
      ),
    ),
  );
}

/*
 * Some columns of a Jacobian times a residual.
 */
export function times(
  J: readonly (readonly number[])[],
  at: readonly number[],
  r: readonly number[],
): number[] {
  return at.map((i: number): number =>
    J.reduce(
      (s: number, row: readonly number[], k: number): number =>
        s + row[i]! * r[k]!,
      0,
    ),
  );
}

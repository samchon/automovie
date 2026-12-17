/**
 * A matrix's transpose.
 */
export function transposeProjectXpbdJointTree(
  rows: readonly (readonly number[])[],
): number[][] {
  return rows[0]!.map((_: number, c: number): number[] =>
    rows.map((row: readonly number[]): number => row[c]!),
  );
}

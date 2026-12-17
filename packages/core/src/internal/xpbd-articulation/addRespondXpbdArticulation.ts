/**
 * Two equal-shaped arrays of rows added entry by entry.
 */
export function addRespondXpbdArticulation(
  left: number[][],
  right: number[][],
): number[][] {
  return left.map((row: number[], i: number): number[] =>
    row.map((value: number, j: number): number => value + right[i]![j]!),
  );
}

/*
 * Transpose of a 3x3 matrix.
 */
export function transpose(m: number[][]): number[][] {
  return [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map((j: number): number => m[j]![i]!),
  );
}

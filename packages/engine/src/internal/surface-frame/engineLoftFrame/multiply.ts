/*
 * Product of two 3x3 matrices.
 */
export function multiply(a: number[][], b: number[][]): number[][] {
  return [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map(
      (j: number): number =>
        a[i]![0]! * b[0]![j]! + a[i]![1]! * b[1]![j]! + a[i]![2]! * b[2]![j]!,
    ),
  );
}

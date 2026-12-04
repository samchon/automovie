/*
 * A 3x3 matrix applied to a vector.
 */
export function apply(
  m: number[][],
  x: readonly [number, number, number],
): [number, number, number] {
  return [0, 1, 2].map(
    (i: number): number =>
      m[i]![0]! * x[0] + m[i]![1]! * x[1] + m[i]![2]! * x[2],
  ) as [number, number, number];
}

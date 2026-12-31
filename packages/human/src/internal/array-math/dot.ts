/** Dot product of two equal-length numeric sequences, summed in index order. */
export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) sum += a[i]! * b[i]!;
  return sum;
}

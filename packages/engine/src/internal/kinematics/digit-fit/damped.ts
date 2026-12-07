/*
 * A normal matrix with its damping on the diagonal.
 */
export function damped(A: number[][], mu: number): number[][] {
  const n: number = A.length;
  const out: number[][] = new Array<number[]>(n);
  for (let i: number = 0; i < n; ++i) {
    const row: number[] = A[i]!;
    const copy: number[] = row.slice();
    copy[i] = copy[i]! + mu;
    out[i] = copy;
  }
  return out;
}

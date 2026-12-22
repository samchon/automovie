/*
 * A normal matrix with its scalar or per-coordinate damping on the diagonal.
 */
export function damped(
  A: number[][],
  mu: number | readonly number[],
): number[][] {
  const n: number = A.length;
  const out: number[][] = new Array<number[]>(n);
  for (let i: number = 0; i < n; ++i) {
    const row: number[] = A[i]!;
    const copy: number[] = row.slice();
    copy[i] = copy[i]! + (typeof mu === "number" ? mu : mu[i]!);
    out[i] = copy;
  }
  return out;
}

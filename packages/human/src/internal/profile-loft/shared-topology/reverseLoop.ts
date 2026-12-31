/** Reverse a cyclic loop while preserving index 0: `[L[0], L[M-1], L[M-2], ..., L[1]]`. */
export function reverseLoop(loop: readonly number[]): number[] {
  const m: number = loop.length;
  const out: number[] = new Array<number>(m);
  for (let k: number = 0; k < m; ++k) out[k] = loop[(m - k) % m]!;
  return out;
}

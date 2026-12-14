/**
 * A row's velocity change along its direction under impulses `lambda`: `(K
 * lambda + u)_r`.
 */
export function velocityXpbdSupportComplementarity(
  k: readonly number[][],
  u: readonly number[],
  lambda: readonly number[],
  r: number,
): number {
  let sum: number = u[r]!;
  for (let s: number = 0; s < lambda.length; ++s) sum += k[r]![s]! * lambda[s]!;
  return sum;
}

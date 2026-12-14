/** Differentiate an integer polynomial with ascending coefficients. */
export function derivative(p: readonly bigint[]): bigint[] {
  return p
    .slice(1)
    .map(
      (coefficient: bigint, i: number): bigint => coefficient * BigInt(i + 1),
    );
}

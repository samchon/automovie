/**
 * Return a binomial coefficient for integer indices 0<=k<=n; callers own
 * finite representability of the multiplicative factors.
 */
export function binomialCoefficient(n: number, k: number): number {
  let v: number = 1;
  for (let i: number = 1; i <= k; i++) v *= (n - i + 1) / i;
  return v;
}

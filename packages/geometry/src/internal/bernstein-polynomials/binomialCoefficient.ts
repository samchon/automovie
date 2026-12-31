/**
 * Return a binomial coefficient for integer indices 0<=k<=n; callers own
 * finite representability of the multiplicative factors. A row request also
 * records the symmetric pairs reached on the way to the centre.
 */
export function binomialCoefficient(
  n: number,
  k: number,
  row?: Float64Array,
): number {
  if (row !== undefined) {
    row[n] = 1;
    row[0] = 1;
  }
  const count: number = Math.min(k, n - k);
  let coefficient: number = 1;
  for (let i: number = 1; i <= count; ++i) {
    // The quotient of the full numerator is an integer. Dividing the
    // multiplier alone first can round even C(11, 5) below 462.
    const product: number = coefficient * (n - i + 1);
    if (product <= Number.MAX_SAFE_INTEGER) {
      coefficient = product / i;
      if (row !== undefined) {
        row[n - i] = coefficient;
        row[i] = coefficient;
      }
      continue;
    }
    let exact: bigint = BigInt(coefficient);
    for (let j: number = i; j <= count; ++j) {
      exact = (exact * BigInt(n - j + 1)) / BigInt(j);
      // The coefficients increase up to the middle of the row.
      if (exact >= 1n << 1024n) {
        row?.fill(Infinity, j, n - j + 1);
        return Infinity;
      }
      if (row !== undefined) {
        row[n - j] = Number(exact);
        row[j] = row[n - j]!;
      }
    }
    return Number(exact);
  }
  return coefficient;
}

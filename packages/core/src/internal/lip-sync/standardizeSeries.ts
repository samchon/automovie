/*
 * Standardize a series to zero mean and unit variance, or return null for a
 * constant one.
 */
export function standardizeSeries(
  series: ArrayLike<number>,
): Float64Array | null {
  const length: number = series.length;
  let mean: number = 0;
  for (let index: number = 0; index < length; ++index) {
    mean += series[index]! / length;
  }
  let variance: number = 0;
  for (let index: number = 0; index < length; ++index)
    variance += (series[index]! - mean) ** 2 / length;
  if (variance <= 1e-24) return null;
  const deviation: number = Math.sqrt(variance);
  return Float64Array.from(
    { length },
    (_: unknown, index: number): number => (series[index]! - mean) / deviation,
  );
}

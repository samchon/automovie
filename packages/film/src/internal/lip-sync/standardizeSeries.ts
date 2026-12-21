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
  for (let index: number = 0; index < length; ++index) {
    const delta: number = series[index]! - mean;
    variance += (delta * delta) / length;
  }
  if (variance <= 1e-24) return null;
  const deviation: number = Math.sqrt(variance);
  const standardized: Float64Array = new Float64Array(length);
  for (let index: number = 0; index < length; ++index)
    standardized[index] = (series[index]! - mean) / deviation;
  return standardized;
}

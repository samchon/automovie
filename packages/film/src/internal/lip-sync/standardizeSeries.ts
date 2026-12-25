/**
 * Minimum variance in squared series units (`1e-24`, corresponding to a
 * standard deviation of `1e-12` in dimensionless mouth-opening or audio-
 * activity shares on `[0, 1]`, well above binary64 rounding noise `~1e-16`).
 * At or below this limit the series is treated as constant and `null` is
 * returned so {@link measureLipSyncLag} reports `"inconclusive"`.
 */
const CONSTANT_VARIANCE_LIMIT: number = 1e-24;

/**
 * Standardize a series to zero mean and unit variance, or return null for a
 * constant one. A null in it is no value: it counts for neither and stays as NaN.
 */
export function standardizeSeries(
  series: ArrayLike<number | null>,
): Float64Array | null {
  const values: Float64Array = Float64Array.from(series, (value): number => value ?? NaN);
  const read: Float64Array = values.filter((value) => !Number.isNaN(value));
  const mean: number = read.reduce((sum, value) => sum + value / read.length, 0);
  const variance: number = read.reduce((sum, value) => sum + (value - mean) ** 2 / read.length, 0);
  if (variance <= CONSTANT_VARIANCE_LIMIT) return null;
  const deviation: number = Math.sqrt(variance);
  return values.map((value) => (value - mean) / deviation);
}

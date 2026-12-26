/**
 * Standardize a series to zero mean and unit variance, or return null for a
 * constant one. A null in it is no value: it counts for neither and stays as NaN.
 * The optional zeroed mask records those gaps for the lag search.
 */
export function standardizeSeries(
  series: ArrayLike<number | null>,
  gaps?: Uint8Array,
): Float64Array | null {
  const values: Float64Array = new Float64Array(series.length);
  let least: number = Infinity;
  let most: number = -Infinity;
  let count: number = 0;
  for (let i: number = 0; i < values.length; ++i) {
    const value: number | null | undefined = series[i];
    if (value === null || value === undefined) {
      (gaps ??= new Uint8Array(values.length))[i] = 1;
      values[i] = NaN;
      continue;
    }
    values[i] = value;
    least = Math.min(least, value);
    most = Math.max(most, value);
    ++count;
  }
  if (count < 2 || least === most) return null;

  // Shift and scale to [0,1] before squaring. Halve opposite extremes only
  // when their span would overflow, preserving even a one-subnormal span.
  const scale: number = most - least > Number.MAX_VALUE ? 0.5 : 1;
  const bottom: number = least * scale;
  const span: number = most * scale - bottom;
  let sum: number = 0;
  for (let i: number = 0; i < values.length; ++i) {
    if (gaps?.[i]) continue;
    const scaled: number = (values[i]! * scale - bottom) / span;
    values[i] = scaled;
    sum += scaled;
  }
  const mean: number = sum / count;
  let squares: number = 0;
  for (let i: number = 0; i < values.length; ++i) {
    if (gaps?.[i]) continue;
    const centred: number = values[i]! - mean;
    values[i] = centred;
    squares += centred * centred;
  }
  const deviation: number = Math.sqrt(squares / count);
  for (let i: number = 0; i < values.length; ++i)
    values[i] = values[i]! / deviation;
  return values;
}

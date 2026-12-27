/** First row reaching a displacement from the beginning of a piece. */
export function firstTableRow(
  rows: Float64Array,
  width: number,
  origin: number,
  minimum: number,
): number {
  let low: number = 0;
  let high: number = rows.length / width;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    const distance: number = rows[mid * width]! - origin;
    if (distance < minimum) low = mid + 1;
    else high = mid;
  }
  return low * width;
}

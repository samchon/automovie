/** First row reaching a displacement, or strictly beyond it when selecting a line from its left knot. */
export function firstTableRow(
  rows: Float64Array,
  width: number,
  origin: number,
  minimum: number,
  strict: boolean = false,
): number {
  let low: number = 0;
  let high: number = rows.length / width;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    const distance: number = rows[mid * width]! - origin;
    if (distance < minimum || (strict && distance === minimum)) low = mid + 1;
    else high = mid;
  }
  return low * width;
}

/**
 * The mean over a triangle of its depth where it lies below a plane, from the
 * signed depths of its three corners (positive below, negative above).
 */
export function meanTriangleDepth(a: number, b: number, c: number): number {
  let low: number = a;
  let middle: number = b;
  let high: number = c;
  if (low > middle) {
    const tmp: number = low;
    low = middle;
    middle = tmp;
  }
  if (middle > high) {
    const tmp: number = middle;
    middle = high;
    high = tmp;
  }
  if (low > middle) {
    const tmp: number = low;
    low = middle;
    middle = tmp;
  }
  if (low >= 0) return (a + b + c) / 3;
  return middle <= 0
    ? (high * high * high) / (3 * (high - low) * (high - middle))
    : (a + b + c) / 3 -
        (low * low * low) / (3 * (low - middle) * (low - high));
}

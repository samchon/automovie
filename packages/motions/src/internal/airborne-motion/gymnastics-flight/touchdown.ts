/**
 * The first second at which a falling body's lowest point comes down to a
 * height.
 * Parameter start: A second at which the lowest point is above the height.
 * Parameter end: A later second at which it is at or below it.
 * Parameter lowest: The lowest point's height at a second.
 * Parameter height: The height, metres.
 * Returns: The second, within a tenth of a millisecond, or within adjacent
 * seconds where they lie further apart than that.
 */
export function touchdown(
  start: number,
  end: number,
  lowest: (t: number) => number,
  height: number,
): number {
  let low: number = start;
  let high: number = end;
  while (high - low > 1e-4) {
    const middle: number = (low + high) / 2;
    if (middle === low || middle === high) break;
    if (lowest(middle) > height) low = middle;
    else high = middle;
  }
  return high;
}

/** Last interval of rising ends that starts at or before a value. */
export function findLoftInterval(ends: Float64Array, value: number): number {
  let low: number = 0;
  let high: number = ends.length - 2;
  while (low < high) {
    const middle: number = (low + high + 1) >> 1;
    if (ends[middle]! <= value) low = middle;
    else high = middle - 1;
  }
  return low;
}

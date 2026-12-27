/** Ascending Float64Array order, including signed zeros and unordered keys. */
export function compareDoubles(left: number, right: number): number {
  if (left < right) return -1;
  if (left > right) return 1;
  if (Object.is(left, right)) return 0;
  // Use the specified numeric ordering for the remaining ties.
  return Object.is(new Float64Array([left, right]).sort()[0], left) ? -1 : 1;
}

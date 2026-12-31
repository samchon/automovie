/** Ascending Float64Array order, including signed zeros and unordered keys. */
export function compareDoubles(left: number, right: number): number {
  if (left < right) return -1;
  if (left > right) return 1;
  if (Object.is(left, right)) return 0;
  // On the remaining pairs Math.max returns the last item of the typed
  // order, either positive zero or the unordered operand.
  return Object.is(Math.max(left, right), left) ? 1 : -1;
}

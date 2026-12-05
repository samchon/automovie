/**
 * Encode the sorted string pair as JSON, preserving symmetry without delimiter
 * collisions in authored ids.
 */
export function pairKey(left: string, right: string): string {
  return JSON.stringify(left < right ? [left, right] : [right, left]);
}

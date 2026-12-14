/**
 * Constant-work safe-index predicate used before solidity lookup; the limit is
 * the authored count and is admitted separately. No state is retained.
 */
export function inside(value: number, limit: number): boolean {
  return (
    value >= 0 &&
    value < limit &&
    value <= Number.MAX_SAFE_INTEGER &&
    Math.floor(value) === value
  );
}

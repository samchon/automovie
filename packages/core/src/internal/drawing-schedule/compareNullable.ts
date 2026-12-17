/*
 * Order null before finite measurements, otherwise subtract the numeric values;
 * equal values compare as zero. The admitted finite-size premise keeps sorting
 * meaningful, and this constant-work predicate retains no state.
 */
export function compareNullable(
  left: number | null,
  right: number | null,
): number {
  return left === right
    ? 0
    : left === null
      ? -1
      : right === null
        ? 1
        : left - right;
}

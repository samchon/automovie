/** Require a nonempty coefficient row, of the expected count if given. */
export function assertCurve64Count(
  row: readonly unknown[],
  expected?: number,
): void {
  if (row.length === 0 || (expected !== undefined && row.length !== expected))
    throw new Error("Complete dense coefficients required");
}

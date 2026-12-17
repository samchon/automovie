/*
 * Throw unless `value` is `null` or a number at or above zero.
 */
export function requireOptionalDepth(
  value: number | null,
  label: string,
): void {
  if (value !== null && value < 0)
    throw new Error(
      `${label} must be null or at or above zero, but was ${value}`,
    );
}

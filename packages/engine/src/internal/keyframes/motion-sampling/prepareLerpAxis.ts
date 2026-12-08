/**
 * Prepare one axis; `null` is treated as 0 but preserved when both sides are
 * null.
 */
export function prepareLerpAxis(
  a: number | null,
  b: number | null,
): (u: number) => number | null {
  if (a === null && b === null) return (): null => null;
  const from: number = a ?? 0;
  const travel: number = (b ?? 0) - (a ?? 0);
  return (u: number): number => from + travel * u;
}

/** Keep a signed 32-bit step count only if decoding it restores the source value. */
export function countSteps(
  value: number,
  steps: number,
  single: boolean,
): number | null {
  const count: number = Math.round(value * steps) | 0;
  const restored: number = count / steps;
  return Object.is(single ? Math.fround(restored) : restored, value)
    ? count
    : null;
}

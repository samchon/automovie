/** Whether two unit vectors are equal to rounding. */
export function sameDirection(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): boolean {
  return (
    Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <
    1e-12
  );
}

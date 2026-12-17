/**
 * Blend from `a` toward `b` (degrees) along the shortest angular arc.
 */
export function prepareFollowPathBlendYaw(
  a: number,
  b: number,
): (
  u: number,
) => number {
  const arc: number = ((((b - a) % 360) + 540) % 360) - 180;
  return (u: number): number => a + arc * u;
}

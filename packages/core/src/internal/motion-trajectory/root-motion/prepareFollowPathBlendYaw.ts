import { wrapDegrees } from "../../scalar-arithmetic/scalarArithmetic/wrapDegrees";

/**
 * Blend from `a` toward `b` (degrees) along the shortest angular arc.
 */
export function prepareFollowPathBlendYaw(
  a: number,
  b: number,
): (
  u: number,
) => number {
  const arc: number = wrapDegrees(b - a);
  return (u: number): number => a + arc * u;
}

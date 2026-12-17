/**
 * Recover a nonnegative vertical leg without squaring a large radius.
 */
export function verticalQuadrupedRootRange(
  radius: number,
  horizontal: number,
): number {
  const ratio: number = horizontal / radius;
  return radius * Math.sqrt((1 - ratio) * (1 + ratio));
}

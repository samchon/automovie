/**
 * Whether a restriction stays inside its original interval.
 *
 * It keeps the original parameter support without extending ownership.
 */
export function createConstructionProfileInside(
  value: readonly [number, number],
  owner: readonly [number, number],
): boolean {
  return value[0] >= owner[0] && value[1] <= owner[1];
}

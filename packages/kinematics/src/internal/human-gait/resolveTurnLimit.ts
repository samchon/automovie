/**
 * Resolve how far one foot turns past the other in a turn in place, degrees.
 *
 * Khobkhun, Hollands and Richards 2022: a foot yaws 74, 89 and 95 degrees a
 * step in turns of 90, 135 and 180 degrees. Read linearly between them.
 *
 * @param angle The whole turn, degrees, in either direction.
 */
export function resolveTurnLimit(angle: number): number {
  const size: number = Math.abs(angle);
  if (size <= 90) return 74;
  if (size <= 135) return 74 + (size - 90) / 45 * 15;
  return 89 + (size - 135) / 45 * 6;
}

/**
 * A section's angles with its half of the frontal inclination.
 */
export function listed(
  angles: readonly [number, number, number] | undefined,
  lateral: number,
  ratio: number,
): [number, number, number] {
  const [pitch, roll, yaw] = angles ?? [0, 0, 0];
  return [pitch, roll + (lateral * ratio) / 2, yaw];
}

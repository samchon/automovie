/**
 * Two harmonics at an angle.
 */
export function humanJointTransitionEvaluate(
  t: readonly [number, number, number, number, number],
  phi: number,
): number {
  return (
    t[0] +
    t[1] * Math.cos(phi) +
    t[2] * Math.sin(phi) +
    t[3] * Math.cos(2 * phi) +
    t[4] * Math.sin(2 * phi)
  );
}

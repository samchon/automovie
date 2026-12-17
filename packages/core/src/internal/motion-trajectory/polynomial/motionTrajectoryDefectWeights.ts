/**
 * The two endpoint-vanishing basis functions' derivative weights.
 */
export function motionTrajectoryDefectWeights(
  u: number,
): readonly [number, number] {
  const u2: number = u * u;
  const u3: number = u2 * u;
  return [2 * u - 6 * u2 + 4 * u3, 3 * u2 - 8 * u3 + 5 * u3 * u];
}

export function isHumanArmTrajectoryBoxSeparated(
  low: number,
  high: number,
): number {
  return low - high - 1e-9 * Math.max(1, Math.abs(low), Math.abs(high));
}

/**
 * Clamp a turn to half a range either way.
 */
export function clampQuadrupedScapula(angle: number, range: number): number {
  const half: number = (range * Math.PI) / 360;
  return Math.max(-half, Math.min(half, angle));
}

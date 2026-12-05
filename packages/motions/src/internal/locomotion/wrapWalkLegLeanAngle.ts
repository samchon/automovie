/**
 * An angle, radians, as its principal value in (-pi, pi].
 */
export function wrapWalkLegLeanAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

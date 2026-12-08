/**
 * An angle in the turn nearest another, radians, so a curve between them turns
 * through the smaller arc.
 */
export function unwrapHumanAngle(near: number, value: number): number {
  return value - 2 * Math.PI * Math.round((value - near) / (2 * Math.PI));
}

/**
 * The angle below the level, degrees, at which a length drops by a height.
 */
export function down(drop: number, length: number): number {
  return (Math.asin(Math.max(-1, Math.min(1, drop / length))) * 180) / Math.PI;
}

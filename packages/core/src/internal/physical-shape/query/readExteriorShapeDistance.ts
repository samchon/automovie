export function readExteriorShapeDistance(
  x: number,
  y: number,
  z: number,
): number {
  return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0));
}

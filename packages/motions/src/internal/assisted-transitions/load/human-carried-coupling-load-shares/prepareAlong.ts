/**
 * A plan offset's part along the line at an angle, radians.
 */
export function prepareAlong(angle: number): (x: number, z: number) => number {
  const ux: number = Math.cos(angle);
  const uz: number = Math.sin(angle);
  return (x: number, z: number): number => x * ux + z * uz;
}

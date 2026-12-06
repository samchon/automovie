/**
 * The rotation angle, degrees, of a unit quaternion whose absolute dot with the
 * asked one is `dot`.
 */
export function angle(dot: number): number {
  return (2 * Math.acos(dot) * 180) / Math.PI;
}

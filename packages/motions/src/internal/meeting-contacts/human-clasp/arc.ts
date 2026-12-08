/**
 * An angle in degrees carried as the arc it swings at a length in metres,
 * millimetres.
 */
export function arc(degrees: number, length: number): number {
  return ((degrees * Math.PI) / 180) * 1000 * length;
}

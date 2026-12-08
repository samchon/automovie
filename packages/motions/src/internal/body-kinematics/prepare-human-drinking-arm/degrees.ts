/**
 * The angle whose cosine is given, clamped to [-1, 1], degrees.
 */
export function degrees(cosine: number): number {
  return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
}

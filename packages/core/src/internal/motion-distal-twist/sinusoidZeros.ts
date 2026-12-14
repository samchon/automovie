/**
 * The at most two angles, radians, where `h[0] + h[1] cos r + h[2] sin r` is
 * zero: `atan2(h[2], h[1]) ± acos(-h[0] / R)`, `R` the harmonic's amplitude;
 * none where it never reaches zero or has no amplitude.
 */
export function sinusoidZeros(h: readonly number[]): number[] {
  const radius: number = Math.hypot(h[1]!, h[2]!);
  if (radius <= 1e-12 || Math.abs(h[0]!) > radius) return [];
  const centre: number = Math.atan2(h[2]!, h[1]!);
  const spread: number = Math.acos(Math.max(-1, Math.min(1, -h[0]! / radius)));
  return [centre + spread, centre - spread];
}

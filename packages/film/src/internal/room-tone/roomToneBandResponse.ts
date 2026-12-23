import type { IRoomToneBand } from "./IRoomToneBand";

/**
 * Complex response of one band, its section run twice and without its gain, at
 * an angular frequency in radians per sample.
 */
export function roomToneBandResponse(
  band: Omit<IRoomToneBand, "gain">,
  omega: number,
): readonly [number, number] {
  const c1: number = Math.cos(omega);
  const s1: number = Math.sin(omega);
  const c2: number = Math.cos(2 * omega);
  const s2: number = Math.sin(2 * omega);
  const nr: number = band.b0 * (1 - c2);
  const ni: number = band.b0 * s2;
  const dr: number = 1 + band.a1 * c1 + band.a2 * c2;
  const di: number = -(band.a1 * s1 + band.a2 * s2);
  const d: number = dr * dr + di * di;
  const hr: number = (nr * dr + ni * di) / d;
  const hi: number = (ni * dr - nr * di) / d;
  return [hr * hr - hi * hi, 2 * hr * hi];
}

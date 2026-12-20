import type { IRoomToneBand } from "./IRoomToneBand";

/** The bank's summed response at one angular frequency, as `[re, im]`. */
export function roomToneBankResponse(
  bank: readonly IRoomToneBand[],
  omega: number,
): [number, number] {
  const c1: number = Math.cos(omega);
  const s1: number = Math.sin(omega);
  const c2: number = Math.cos(2 * omega);
  const s2: number = Math.sin(2 * omega);
  let re: number = 0;
  let im: number = 0;
  for (const band of bank) {
    // H(z) = b0 (1 − z^−2) / (1 + a1 z^−1 + a2 z^−2) at z = e^jω, squared
    // for the two stages.
    const nr: number = band.b0 * (1 - c2);
    const ni: number = band.b0 * s2;
    const dr: number = 1 + band.a1 * c1 + band.a2 * c2;
    const di: number = -(band.a1 * s1 + band.a2 * s2);
    const d: number = dr * dr + di * di;
    const hr: number = (nr * dr + ni * di) / d;
    const hi: number = (ni * dr - nr * di) / d;
    re += band.gain * (hr * hr - hi * hi);
    im += band.gain * 2 * hr * hi;
  }
  return [re, im];
}

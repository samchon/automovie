import type { IRoomToneBand } from "./IRoomToneBand";
import { ROOM_TONE_GRID_POINTS } from "./ROOM_TONE_GRID_POINTS";

/**
 * The bank's power gain for white input: the mean over ω in (0, π) of |Σ g_k
 * H_k(e^jω)|², on a midpoint grid of 8192 frequencies, which equals the output
 * variance over the input variance.
 */
export function roomToneBankPower(bank: readonly IRoomToneBand[]): number {
  const bandCount: number = bank.length;
  const gains: Float64Array = new Float64Array(bandCount);
  const b0s: Float64Array = new Float64Array(bandCount);
  const a1s: Float64Array = new Float64Array(bandCount);
  const a2s: Float64Array = new Float64Array(bandCount);
  for (let k: number = 0; k < bandCount; ++k) {
    const band: IRoomToneBand = bank[k]!;
    gains[k] = band.gain;
    b0s[k] = band.b0;
    a1s[k] = band.a1;
    a2s[k] = band.a2;
  }
  const points: number = ROOM_TONE_GRID_POINTS;
  let sum: number = 0;
  for (let index: number = 0; index < points; ++index) {
    const omega: number = (Math.PI * (index + 0.5)) / points;
    const c1: number = Math.cos(omega);
    const s1: number = Math.sin(omega);
    const c2: number = Math.cos(2 * omega);
    const s2: number = Math.sin(2 * omega);
    const oneMinusC2: number = 1 - c2;
    let re: number = 0;
    let im: number = 0;
    for (let k: number = 0; k < bandCount; ++k) {
      const b0: number = b0s[k]!;
      const a1: number = a1s[k]!;
      const a2: number = a2s[k]!;
      const nr: number = b0 * oneMinusC2;
      const ni: number = b0 * s2;
      const dr: number = 1 + a1 * c1 + a2 * c2;
      const di: number = -(a1 * s1 + a2 * s2);
      const d: number = dr * dr + di * di;
      const hr: number = (nr * dr + ni * di) / d;
      const hi: number = (ni * dr - nr * di) / d;
      const gain: number = gains[k]!;
      re += gain * (hr * hr - hi * hi);
      im += gain * 2 * hr * hi;
    }
    sum += re * re + im * im;
  }
  return sum / points;
}

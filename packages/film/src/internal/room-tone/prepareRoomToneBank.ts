import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import { ROOM_TONE_FIT_PASSES } from "./ROOM_TONE_FIT_PASSES";
import { ROOM_TONE_GRID_POINTS } from "./ROOM_TONE_GRID_POINTS";
import { ROOM_TONE_Q } from "./ROOM_TONE_Q";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Prepare the octave bank for a tilt: cookbook band-pass sections with constant
 * 0 dB peak gain and band gains in dB per octave from 1 kHz, then fitted so the
 * bank's own octave-band energies slope by the tilt.
 *
 * Each band runs its section twice, so its skirts fall 12 dB per octave and its
 * octave-band leakage falls 9 dB per octave: one section's 6 dB skirts leak
 * energy falling only 3 dB per octave, which no gain can steepen, and a tilt
 * below about −3 dB per octave flattened to it. The neighbours still leak, so
 * the nominal gains alone miss a steep tilt. The fit corrects that in closed
 * form from the bank's response, never from a realization: each of
 * ROOM_TONE_FIT_PASSES passes integrates the response's energy over each band's
 * octave, `[f / √2, f √2)`, and moves each gain by its octave's departure from
 * the tilt, the mean departure removed because the level is set afterwards.
 *
 * The bank holds coefficients only; each bed runs it with its own history, as
 * Godot's `AudioFilterSW::prepare_coefficients` fills `Coeffs` that each
 * `Processor` reads with its own state.
 */
export function prepareRoomToneBank(
  tilt: number,
  rate: number,
): readonly IRoomToneBand[] {
  const bandsHz: readonly number[] = AUTOMOVIE_ROOM_TONE.bandsHz;
  const bandCount: number = bandsHz.length;
  const gains: Float64Array = new Float64Array(bandCount);
  const b0s: Float64Array = new Float64Array(bandCount);
  const a1s: Float64Array = new Float64Array(bandCount);
  const a2s: Float64Array = new Float64Array(bandCount);
  const log2Ratio: Float64Array = new Float64Array(bandCount);
  const loHz: Float64Array = new Float64Array(bandCount);
  const hiHz: Float64Array = new Float64Array(bandCount);
  for (let k: number = 0; k < bandCount; ++k) {
    const hz: number = bandsHz[k]!;
    const omega: number = (2 * Math.PI * hz) / rate;
    const alpha: number = Math.sin(omega) / (2 * ROOM_TONE_Q);
    const a0: number = 1 + alpha;
    const log2Hz: number = Math.log2(hz / 1000);
    log2Ratio[k] = log2Hz;
    loHz[k] = hz / Math.SQRT2;
    hiHz[k] = hz * Math.SQRT2;
    gains[k] = powBinary64(10, ((tilt - 10 * Math.log10(2)) * log2Hz) / 20);
    b0s[k] = alpha / a0;
    a1s[k] = (-2 * Math.cos(omega)) / a0;
    a2s[k] = (1 - alpha) / a0;
  }

  // Filter coefficients (b0, a1, a2) stay fixed across fit passes; precompute
  // each band's squared transfer function at every in-octave grid frequency once.
  const points: number = ROOM_TONE_GRID_POINTS;
  const pointBand: Int32Array = new Int32Array(points);
  let activePoints: number = 0;
  let bandCursor: number = 0;
  for (let index: number = 0; index < points; ++index) {
    const omega: number = (Math.PI * (index + 0.5)) / points;
    const hz: number = (omega * rate) / (2 * Math.PI);
    while (bandCursor < bandCount && hz >= hiHz[bandCursor]!) ++bandCursor;
    if (bandCursor < bandCount && hz >= loHz[bandCursor]!) {
      pointBand[index] = bandCursor;
      ++activePoints;
    } else {
      pointBand[index] = -1;
    }
  }
  const activeBins: Int32Array = new Int32Array(activePoints);
  const respRe: Float64Array = new Float64Array(activePoints * bandCount);
  const respIm: Float64Array = new Float64Array(activePoints * bandCount);
  let slot: number = 0;
  for (let index: number = 0; index < points; ++index) {
    const bin: number = pointBand[index]!;
    if (bin < 0) continue;
    activeBins[slot] = bin;
    const omega: number = (Math.PI * (index + 0.5)) / points;
    const c1: number = Math.cos(omega);
    const s1: number = Math.sin(omega);
    const c2: number = Math.cos(2 * omega);
    const s2: number = Math.sin(2 * omega);
    const base: number = slot * bandCount;
    for (let k: number = 0; k < bandCount; ++k) {
      const b0: number = b0s[k]!;
      const a1: number = a1s[k]!;
      const a2: number = a2s[k]!;
      const nr: number = b0 * (1 - c2);
      const ni: number = b0 * s2;
      const dr: number = 1 + a1 * c1 + a2 * c2;
      const di: number = -(a1 * s1 + a2 * s2);
      const d: number = dr * dr + di * di;
      const hr: number = (nr * dr + ni * di) / d;
      const hi: number = (ni * dr - nr * di) / d;
      respRe[base + k] = hr * hr - hi * hi;
      respIm[base + k] = 2 * hr * hi;
    }
    ++slot;
  }

  const energies: Float64Array = new Float64Array(bandCount);
  const departures: Float64Array = new Float64Array(bandCount);
  for (let pass: number = 0; pass < ROOM_TONE_FIT_PASSES; ++pass) {
    energies.fill(0);
    for (let p: number = 0; p < activePoints; ++p) {
      const base: number = p * bandCount;
      let re: number = 0;
      let im: number = 0;
      for (let k: number = 0; k < bandCount; ++k) {
        const gain: number = gains[k]!;
        re += gain * respRe[base + k]!;
        im += gain * respIm[base + k]!;
      }
      energies[activeBins[p]!]! += re * re + im * im;
    }
    let mean: number = 0;
    for (let k: number = 0; k < bandCount; ++k) {
      const dep: number = 10 * Math.log10(energies[k]!) - tilt * log2Ratio[k]!;
      departures[k] = dep;
      mean += dep;
    }
    mean /= bandCount;
    for (let k: number = 0; k < bandCount; ++k)
      gains[k] = gains[k]! * powBinary64(10, -(departures[k]! - mean) / 20);
  }

  const bank: IRoomToneBand[] = new Array<IRoomToneBand>(bandCount);
  for (let k: number = 0; k < bandCount; ++k)
    bank[k] = {
      gain: gains[k]!,
      b0: b0s[k]!,
      a1: a1s[k]!,
      a2: a2s[k]!,
    };
  return bank;
}

import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import { ROOM_TONE_FIT_PASSES } from "./ROOM_TONE_FIT_PASSES";
import { ROOM_TONE_Q } from "./ROOM_TONE_Q";
import { roomToneOctaveEnergies } from "./roomToneOctaveEnergies";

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
  let bank: IRoomToneBand[] = AUTOMOVIE_ROOM_TONE.bandsHz.map(
    (hz: number): IRoomToneBand => {
      const omega: number = (2 * Math.PI * hz) / rate;
      const alpha: number = Math.sin(omega) / (2 * ROOM_TONE_Q);
      const a0: number = 1 + alpha;
      return {
        gain: powBinary64(
          10,
          ((tilt - 10 * Math.log10(2)) * Math.log2(hz / 1000)) / 20,
        ),
        b0: alpha / a0,
        a1: (-2 * Math.cos(omega)) / a0,
        a2: (1 - alpha) / a0,
      };
    },
  );
  for (let pass: number = 0; pass < ROOM_TONE_FIT_PASSES; ++pass) {
    const energies: number[] = roomToneOctaveEnergies(bank, rate);
    const departures: number[] = AUTOMOVIE_ROOM_TONE.bandsHz.map(
      (hz: number, index: number): number =>
        10 * Math.log10(energies[index]!) - tilt * Math.log2(hz / 1000),
    );
    const mean: number =
      departures.reduce(
        (sum: number, value: number): number => sum + value,
        0,
      ) / departures.length;
    bank = bank.map(
      (band: IRoomToneBand, index: number): IRoomToneBand => ({
        gain: band.gain * powBinary64(10, -(departures[index]! - mean) / 20),
        b0: band.b0,
        a1: band.a1,
        a2: band.a2,
      }),
    );
  }
  return bank;
}

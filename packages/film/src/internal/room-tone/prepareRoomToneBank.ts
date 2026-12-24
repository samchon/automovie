import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomTonePreparedBank } from "./IRoomTonePreparedBank";
import type { IRoomToneSlope } from "./IRoomToneSlope";
import { ROOM_TONE_Q } from "./ROOM_TONE_Q";
import { fitRoomToneGains } from "./fitRoomToneGains";
import { prepareRoomToneSlope } from "./prepareRoomToneSlope";
import { roomToneBankPower } from "./roomToneBankPower";
import { roomToneRunIn } from "./roomToneRunIn";

/**
 * Prepare the filters of a tilt: a slope that carries the tilt, then the octave
 * bands below half the rate, whose gains correct the ends of the slope.
 *
 * Each band is the cookbook band-pass with 0 dB peak gain, run twice. Bands
 * alone cannot hold a steep tilt, because the skirts of the loud octaves cover
 * the quiet ones; behind the slope every band has nearly the same gain.
 *
 * The bank holds coefficients only; each bed runs it with its own history, as
 * Godot's `AudioFilterSW::prepare_coefficients` fills `Coeffs` that each
 * `Processor` reads with its own state.
 */
export function prepareRoomToneBank(
  tilt: number,
  rate: number,
): IRoomTonePreparedBank {
  const bandsHz: readonly number[] = AUTOMOVIE_ROOM_TONE.bandsHz.filter(
    (hz: number): boolean => hz < rate / 2,
  );
  const slope: readonly IRoomToneSlope[] = prepareRoomToneSlope(
    tilt,
    rate,
    bandsHz,
  );
  const sections: Omit<IRoomToneBand, "gain">[] = bandsHz.map(
    (hz: number): Omit<IRoomToneBand, "gain"> => {
      const omega: number = (2 * Math.PI * hz) / rate;
      const alpha: number = Math.sin(omega) / (2 * ROOM_TONE_Q);
      return {
        b0: alpha / (1 + alpha),
        a1: (-2 * Math.cos(omega)) / (1 + alpha),
        a2: (1 - alpha) / (1 + alpha),
      };
    },
  );
  const { gains, error }: { gains: readonly number[]; error: number } =
    fitRoomToneGains({ slope, bands: sections, bandsHz, tilt, rate });
  const bands: IRoomToneBand[] = sections.map(
    (section: Omit<IRoomToneBand, "gain">, k: number): IRoomToneBand => ({
      gain: gains[k]!,
      ...section,
    }),
  );
  const runIn: number = roomToneRunIn(slope, bands);
  return {
    slope,
    bands,
    error,
    runIn,
    power: roomToneBankPower(slope, bands, runIn),
  };
}

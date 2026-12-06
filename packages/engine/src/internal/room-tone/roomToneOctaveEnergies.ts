import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import { ROOM_TONE_GRID_POINTS } from "./ROOM_TONE_GRID_POINTS";
import { roomToneBankResponse } from "./roomToneBankResponse";

/**
 * The bank's response energy over each band's octave, `[f / √2, f √2)`, on the
 * same midpoint grid roomToneBankPower uses, in the bank's order.
 */
export function roomToneOctaveEnergies(
  bank: readonly IRoomToneBand[],
  rate: number,
): number[] {
  const energies: number[] = bank.map((): number => 0);
  const points: number = ROOM_TONE_GRID_POINTS;
  for (let index: number = 0; index < points; ++index) {
    const omega: number = (Math.PI * (index + 0.5)) / points;
    const hz: number = (omega * rate) / (2 * Math.PI);
    const band: number = AUTOMOVIE_ROOM_TONE.bandsHz.findIndex(
      (centre: number): boolean =>
        hz >= centre / Math.SQRT2 && hz < centre * Math.SQRT2,
    );
    if (band < 0) continue;
    const [re, im]: [number, number] = roomToneBankResponse(bank, omega);
    energies[band]! += re * re + im * im;
  }
  return energies;
}

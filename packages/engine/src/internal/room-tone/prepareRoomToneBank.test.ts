import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import { prepareRoomToneBank } from "./prepareRoomToneBank";
import { roomToneOctaveEnergies } from "./roomToneOctaveEnergies";

const RATE: number = 48_000;

describe("prepareRoomToneBank", (): void => {
  // The fit holds from white noise (+3.01) down to −4.5 dB per octave; below
  // that its fixed-point update diverges (1.74 dB at −6), a reported defect.
  test("fits the octave energies to the tilt within 0.07 dB from +3.01 to −4.5", (): void => {
    for (const tilt of [3.01, 0, -3, -4.5]) {
      const bank: readonly IRoomToneBand[] = prepareRoomToneBank(tilt, RATE);
      const levels: number[] = roomToneOctaveEnergies(bank, RATE).map(
        (energy: number, index: number): number =>
          10 * Math.log10(energy) - tilt * Math.log2(AUTOMOVIE_ROOM_TONE.bandsHz[index]! / 1000),
      );
      const spread: number = Math.max(...levels) - Math.min(...levels);
      assert.ok(spread < 0.07, `tilt ${tilt}: spread ${spread}`);
    }
  });

  test("places each section at its cookbook band-pass coefficients", (): void => {
    const bank: readonly IRoomToneBand[] = prepareRoomToneBank(0, RATE);
    AUTOMOVIE_ROOM_TONE.bandsHz.forEach((hz: number, index: number): void => {
      const omega: number = (2 * Math.PI * hz) / RATE;
      const alpha: number = Math.sin(omega) / (2 * (1 / (2 * Math.sinh(Math.LN2 / 2))));
      const band: IRoomToneBand = bank[index]!;
      assert.equal(band.b0, alpha / (1 + alpha));
      assert.equal(band.a1, (-2 * Math.cos(omega)) / (1 + alpha));
      assert.equal(band.a2, (1 - alpha) / (1 + alpha));
    });
  });
});

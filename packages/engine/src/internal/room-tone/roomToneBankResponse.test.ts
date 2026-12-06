import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import { createRoomToneBank } from "./createRoomToneBank";
import { filterRoomToneBand } from "./filterRoomToneBand";
import type { IRoomToneBand } from "./IRoomToneBand";
import { roomToneBankPower } from "./roomToneBankPower";
import { roomToneBankResponse } from "./roomToneBankResponse";
import { roomToneOctaveEnergies } from "./roomToneOctaveEnergies";
import { ROOM_TONE_Q } from "./ROOM_TONE_Q";

const RATE: number = 48_000;

/** The cookbook band-pass at `hz` with unit gain and rest state. */
function band(hz: number, gain: number = 1): IRoomToneBand {
  const omega: number = (2 * Math.PI * hz) / RATE;
  const alpha: number = Math.sin(omega) / (2 * ROOM_TONE_Q);
  const a0: number = 1 + alpha;
  return { gain, b0: alpha / a0, a1: (-2 * Math.cos(omega)) / a0, a2: (1 - alpha) / a0, state: Array(8).fill(0) };
}

describe("ROOM_TONE_Q", (): void => {
  test("is the Q of a one-octave bandwidth, √2 to four places", (): void => {
    assert.ok(Math.abs(ROOM_TONE_Q - 1.41421) < 1e-4);
  });
});

describe("filterRoomToneBand", (): void => {
  test("an impulse leaves the two cascaded sections' closed-form response", (): void => {
    const b: IRoomToneBand = band(1000);
    const out: number[] = [1, 0, 0].map((x: number): number => filterRoomToneBand(b, x));
    // One section: h0 = b0, h1 = −a1 b0. Two in cascade: g0 = b0², g1 = 2 b0 h1.
    assert.equal(out[0], b.b0 * b.b0);
    assert.ok(Math.abs(out[1]! - 2 * b.b0 * (-b.a1 * b.b0)) < 1e-18);
  });
});

describe("roomToneBankResponse", (): void => {
  test("a 0 dB band passes its centre at its gain and stops DC and Nyquist", (): void => {
    const omega: number = (2 * Math.PI * 1000) / RATE;
    const [re, im] = roomToneBankResponse([band(1000, 0.5)], omega);
    assert.ok(Math.abs(re - 0.5) < 1e-12 && Math.abs(im) < 1e-12);
    assert.deepEqual(roomToneBankResponse([band(1000)], 0).map(Math.abs), [0, 0]);
  });
});

describe("roomToneBankPower", (): void => {
  test("a silent bank has no power and the power scales with the gain squared", (): void => {
    assert.equal(roomToneBankPower([band(1000, 0)]), 0);
    const unit: number = roomToneBankPower([band(1000)]);
    assert.ok(Math.abs(roomToneBankPower([band(1000, 2)]) - 4 * unit) < 1e-15);
  });
});

describe("roomToneOctaveEnergies", (): void => {
  test("a band's energy peaks in its own octave and falls off two octaves away", (): void => {
    const bank: IRoomToneBand[] = AUTOMOVIE_ROOM_TONE.bandsHz.map((hz: number) => band(hz, hz === 1000 ? 1 : 0));
    const energies: number[] = roomToneOctaveEnergies(bank, RATE);
    const k: number = AUTOMOVIE_ROOM_TONE.bandsHz.indexOf(1000);
    assert.equal(Math.max(...energies), energies[k]);
    for (const [index, energy] of energies.entries())
      if (Math.abs(index - k) >= 2) assert.ok(energy < energies[k]! / 10, `band ${index}`);
  });
});

describe("createRoomToneBank", (): void => {
  // The fit holds from white noise (+3.01) down to −4.5 dB per octave; below
  // that its fixed-point update diverges (1.74 dB at −6), a reported defect.
  test("fits the octave energies to the tilt within 0.07 dB from +3.01 to −4.5", (): void => {
    for (const tilt of [3.01, 0, -3, -4.5]) {
      const bank: IRoomToneBand[] = createRoomToneBank(tilt, RATE);
      const levels: number[] = roomToneOctaveEnergies(bank, RATE).map(
        (energy: number, index: number): number =>
          10 * Math.log10(energy) - tilt * Math.log2(AUTOMOVIE_ROOM_TONE.bandsHz[index]! / 1000),
      );
      const spread: number = Math.max(...levels) - Math.min(...levels);
      assert.ok(spread < 0.07, `tilt ${tilt}: spread ${spread}`);
      for (const b of bank) assert.deepEqual(b.state, [0, 0, 0, 0, 0, 0, 0, 0]);
    }
  });
});

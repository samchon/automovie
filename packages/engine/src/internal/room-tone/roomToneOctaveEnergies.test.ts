import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneBand } from "./IRoomToneBand";
import { roomToneOctaveEnergies } from "./roomToneOctaveEnergies";

const RATE: number = 48_000;

function band(hz: number, gain: number): IRoomToneBand {
  const omega: number = (2 * Math.PI * hz) / RATE;
  const alpha: number = Math.sin(omega) / (2 * Math.SQRT2);
  const a0: number = 1 + alpha;
  return { gain, b0: alpha / a0, a1: (-2 * Math.cos(omega)) / a0, a2: (1 - alpha) / a0 };
}

describe("roomToneOctaveEnergies", (): void => {
  test("a lone band's energy peaks in its own octave and falls off two octaves away", (): void => {
    const bank: IRoomToneBand[] = AUTOMOVIE_ROOM_TONE.bandsHz.map((hz: number) => band(hz, hz === 1000 ? 1 : 0));
    const energies: number[] = roomToneOctaveEnergies(bank, RATE);
    const k: number = AUTOMOVIE_ROOM_TONE.bandsHz.indexOf(1000);
    assert.equal(Math.max(...energies), energies[k]);
    for (const [index, energy] of energies.entries())
      if (Math.abs(index - k) >= 2) assert.ok(energy < energies[k]! / 10, `band ${index}`);
  });

});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import { drawHumanRandom } from "./drawHumanRandom";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import { independentHumanRandomBits } from "./independentHumanRandomBits";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

describe("independentHumanRandomBits", () => {
  test("returns one engine word for 24 bits, the engine's own width", () => {
    const start: IHumanRandomSeedsState = createHumanRandomSeeds(9);
    assert.deepEqual(independentHumanRandomBits(start, 24), drawHumanRandom(start));
  });

  test("concatenates two 15-bit draws for 30 bits, high draw first (libc++ n = 2, w0 = 15)", () => {
    const start: IHumanRandomSeedsState = createHumanRandomSeeds(9);
    const a: IHumanRandomDrawn = drawHumanRandom(start);
    const b: IHumanRandomDrawn = drawHumanRandom(a.state);
    // 2^24 is a multiple of 2^15, so no draw is rejected.
    const expected: number = (a.value & 0x7fff) * 32768 + (b.value & 0x7fff);
    const drawn: IHumanRandomDrawn = independentHumanRandomBits(start, 30);
    assert.equal(drawn.value, expected);
    assert.deepEqual(drawn.state, b.state);
  });

  test("keeps every result within its width", () => {
    let state: IHumanRandomSeedsState = createHumanRandomSeeds(31);
    for (const w of [1, 7, 24, 25, 30, 32]) {
      const drawn: IHumanRandomDrawn = independentHumanRandomBits(state, w);
      assert.ok(drawn.value >= 0 && drawn.value < 2 ** w);
      state = drawn.state;
    }
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

describe("createHumanRandomSeeds", () => {
  test("fills the 24 words from the seeding engine x <- 40014 x mod 2147483563, kept mod 2^24", () => {
    const state: IHumanRandomSeedsState = createHumanRandomSeeds(12345);
    let x: number = 12345;
    const expected: number[] = [];
    for (let i: number = 0; i < 24; ++i) {
      x = (40014 * x) % 2147483563;
      expected.push(x % 16777216);
    }
    assert.deepEqual(state.words, expected);
    assert.equal(state.index, 0);
    assert.equal(state.carry, expected[23] === 0 ? 1 : 0);
  });

  test("seeds zero as the default seed 19780503, as libc++'s seed(0)", () => {
    assert.deepEqual(createHumanRandomSeeds(0), createHumanRandomSeeds(19780503));
  });

  test("reduces a seed modulo the seeding engine's modulus, and a multiple of it to one", () => {
    assert.deepEqual(createHumanRandomSeeds(2147483563 + 7), createHumanRandomSeeds(7));
    assert.deepEqual(createHumanRandomSeeds(2147483563), createHumanRandomSeeds(1));
  });
});

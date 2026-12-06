import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import { drawHumanRandom } from "./drawHumanRandom";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

describe("drawHumanRandom", () => {
  test("gives the C++ standard's 10000th output of a default ranlux24_base, 7937952 ([rand.predef])", () => {
    let state: IHumanRandomSeedsState = createHumanRandomSeeds(19780503);
    let value: number = -1;
    for (let k: number = 0; k < 10000; ++k) {
      const drawn: IHumanRandomDrawn = drawHumanRandom(state);
      value = drawn.value;
      state = drawn.state;
    }
    assert.equal(value, 7937952);
  });

  test("subtracts the long-lag word from the short-lag one with carry, mod 2^24, and leaves its input state unchanged", () => {
    const state: IHumanRandomSeedsState = createHumanRandomSeeds(5);
    const before: number[] = [...state.words];
    const drawn: IHumanRandomDrawn = drawHumanRandom(state);
    const xs: number = before[14]!;
    const xr: number = before[0]!;
    assert.equal(drawn.value, (((xs - xr - state.carry) % 16777216) + 16777216) % 16777216);
    assert.equal(drawn.state.words[0], drawn.value);
    assert.equal(drawn.state.index, 1);
    assert.equal(drawn.state.carry, xs < xr + state.carry ? 1 : 0);
    assert.deepEqual(state.words, before);
  });
});

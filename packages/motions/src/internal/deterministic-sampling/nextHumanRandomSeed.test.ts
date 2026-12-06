import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import { independentHumanRandomBits } from "./independentHumanRandomBits";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";
import { nextHumanRandomSeed } from "./nextHumanRandomSeed";

describe("nextHumanRandomSeed", () => {
  test("draws 30 bits (2^29 < 10^9 <= 2^30), rejects at or above 10^9, and shifts onto [1, 10^9]", () => {
    let state: IHumanRandomSeedsState = createHumanRandomSeeds(19780503);
    for (let k: number = 0; k < 200; ++k) {
      let u: IHumanRandomDrawn = independentHumanRandomBits(state, 30);
      while (u.value >= 1000000000) u = independentHumanRandomBits(u.state, 30);
      const seed: IHumanRandomDrawn = nextHumanRandomSeed(state);
      assert.equal(seed.value, u.value + 1);
      assert.deepEqual(seed.state, u.state);
      state = seed.state;
    }
  });

  test("spreads its seeds uniformly over [1, 10^9]: the mean of 2000 lies within 5% of 5e8", () => {
    let state: IHumanRandomSeedsState = createHumanRandomSeeds(12345);
    let sum: number = 0;
    for (let k: number = 0; k < 2000; ++k) {
      const seed: IHumanRandomDrawn = nextHumanRandomSeed(state);
      assert.ok(seed.value >= 1 && seed.value <= 1000000000);
      sum += seed.value;
      state = seed.state;
    }
    assert.ok(Math.abs(sum / 2000 - 5e8) < 2.5e7);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import { drawHumanRandom } from "./drawHumanRandom";
import { drawHumanRandomBelow } from "./drawHumanRandomBelow";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

describe("drawHumanRandomBelow", () => {
  test("returns the first engine word under the limit, skipping the words at or above it", () => {
    const start: IHumanRandomSeedsState = createHumanRandomSeeds(77);
    const limit: number = 1 << 20;
    let state: IHumanRandomSeedsState = start;
    let skipped: number = 0;
    let first: IHumanRandomDrawn = drawHumanRandom(state);
    while (first.value >= limit) {
      ++skipped;
      state = first.state;
      first = drawHumanRandom(state);
    }
    const below: IHumanRandomDrawn = drawHumanRandomBelow(start, limit);
    assert.equal(below.value, first.value);
    assert.deepEqual(below.state, first.state);
    assert.ok(skipped > 0, "the seed draws a word above the limit first");
  });

  test("never rejects under the engine's whole range 2^24", () => {
    const start: IHumanRandomSeedsState = createHumanRandomSeeds(77);
    assert.deepEqual(drawHumanRandomBelow(start, 16777216), drawHumanRandom(start));
  });
});

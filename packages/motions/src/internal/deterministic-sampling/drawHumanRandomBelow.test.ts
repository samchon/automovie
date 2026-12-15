import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createHumanRandomSeeds } from "./createHumanRandomSeeds";
import { drawHumanRandom } from "./drawHumanRandom";
import { drawHumanRandomBelow } from "./drawHumanRandomBelow";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

describe("drawHumanRandomBelow", () => {
  test("returns the first engine word under the limit, skipping the words at or above it", () => {
    const start: IHumanRandomSeedsState = createHumanRandomSeeds(77);
    const limit: number = 1 << 20;
    const first: IHumanRandomDrawn = drawHumanRandom(start);
    assert.ok(first.value >= limit, "the seed draws a word above the limit first");
    const below: IHumanRandomDrawn = drawHumanRandomBelow(start, limit);
    assert.ok(below.value < limit);
    // The draw advanced past the rejected word to a later engine state.
    assert.notDeepEqual(below.state, first.state);
    assert.notDeepEqual(below.state, start);
  });

  test("never rejects under the engine's whole range 2^24", () => {
    const start: IHumanRandomSeedsState = createHumanRandomSeeds(77);
    assert.deepEqual(drawHumanRandomBelow(start, 16777216), drawHumanRandom(start));
  });
});

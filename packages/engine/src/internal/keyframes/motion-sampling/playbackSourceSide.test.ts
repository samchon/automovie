import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { playbackSourceSide } from "./playbackSourceSide";

describe("playbackSourceSide", () => {
  test("keeps the side on a forward clock and swaps it on a reversed one", () => {
    for (const [side, rate, expected] of [
      ["before", 1, "before"],
      ["after", 0.5, "after"],
      ["before", -1, "after"],
      ["after", -2, "before"],
      ["both", -1, "both"],
    ] as const)
      assert.equal(playbackSourceSide(side, rate), expected, `${side} at ${rate}`);
  });
});

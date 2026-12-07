import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { playbackBoundary } from "./playbackBoundary";

describe("playbackBoundary", () => {
  test("keeps the inward rate, drops it read from both sides and stops it when held", () => {
    const inward = { time: 2, side: "before", rate: -0.5 } as const;
    assert.deepEqual(playbackBoundary(inward), {
      inward,
      both: { time: 2, side: "before", rate: undefined },
      held: { time: 2, side: "before", rate: 0 },
    });
  });
});

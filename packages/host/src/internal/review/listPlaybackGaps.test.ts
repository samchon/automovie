import assert from "node:assert/strict";
import { test } from "vitest";

import { listPlaybackGaps } from "./listPlaybackGaps";

test("names the film frames a page left out, and no step of one or two frames or back", () => {
  const frames = [0, 1, 3, 8, 2, 3].map((index: number) => ({
    mediaTime: index / 24,
    wallTime: 0,
  }));
  assert.deepEqual(listPlaybackGaps(frames, 24), [
    { from: 3 / 24, to: 8 / 24, frames: 4 },
  ]);
});

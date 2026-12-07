import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import { projectedPlaybackBoundary } from "./projectedPlaybackBoundary";

describe("projectedPlaybackBoundary", () => {
  test("projects the boundary with the inward rate, no rate and a held rate", () => {
    const project = (time: number, side: AutoMovieMotionSampleSide, rate: number | undefined): string =>
      `${time} ${side} ${rate}`;
    assert.deepEqual(projectedPlaybackBoundary(2, "after", -1, project), {
      inward: "2 after -1",
      both: "2 after undefined",
      held: "2 after 0",
    });
  });
});

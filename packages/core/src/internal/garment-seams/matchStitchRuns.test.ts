import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { matchStitchRuns } from "./matchStitchRuns";

describe("matchStitchRuns", () => {
  it("joins near corners and breaks the other side at a lone one", () => {
    assert.deepEqual(
      matchStitchRuns([0.3, 0.505, 1], [0.5, 0.8, 1], 1e-2),
      [[0.3, 0.3], [0.505, 0.5], [0.8, 0.8], [1, 1]],
    );
  });

  it("keeps the corners of a piece shorter than the limit apart", () => {
    // Half the shortest piece, 0.002, is the limit here.
    assert.deepEqual(
      matchStitchRuns([0.5, 0.504, 1], [0.503, 1], 1e-2),
      [[0.5, 0.5], [0.504, 0.503], [1, 1]],
    );
  });
});

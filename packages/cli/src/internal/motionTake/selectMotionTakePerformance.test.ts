import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { selectMotionTakePerformance } from "./selectMotionTakePerformance";

describe("selectMotionTakePerformance", () => {
  test("plays the original before the anchor's entry or the branch start, and the branch from then on", () => {
    const pick: (seconds: number, entry?: number) => string = selectMotionTakePerformance({
      entry: 1,
      branchStart: 1,
      source: "original",
      branch: "branch",
    });
    const cases: [number, number | undefined, string][] = [
      [3, 0, "original"],
      [0.5, undefined, "original"],
      [1, undefined, "branch"],
      [0, 2, "original"],
      [1, 2, "branch"],
      [1, 1, "branch"],
    ];
    for (const [seconds, entry, expected] of cases) assert.equal(pick(seconds, entry), expected);
  });
});

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { findCrawlTrunkPitch } from "./findCrawlTrunkPitch";

describe("findCrawlTrunkPitch", () => {
  test("finds the first feasible trunk pitch within the angular bracket", () => {
    // A 120-degree interval halved 24 times leaves a midpoint error below this.
    const tolerance: number = 4e-6;
    for (const threshold of [0, 27.125, 120]) {
      const pitch: number = findCrawlTrunkPitch(
        (degrees: number): boolean => degrees < threshold,
      );
      assert.ok(Math.abs(pitch - threshold) <= tolerance);
    }
  });
});

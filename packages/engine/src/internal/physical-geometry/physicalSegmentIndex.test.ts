import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import { physicalSegmentIndex } from "./physicalSegmentIndex";

describe("physicalSegmentIndex", () => {
  test("finds the first segment of a bone and -1 for an undeclared bone", () => {
    const segments = ["hips", "spine", "hips"].map(
      (bone: string) => ({ bone }) as IAutoMoviePhysicalSegment,
    );
    assert.equal(physicalSegmentIndex({ segments }, "spine"), 1);
    assert.equal(physicalSegmentIndex({ segments }, "hips"), 0);
    assert.equal(physicalSegmentIndex({ segments }, "head"), -1);
    assert.equal(physicalSegmentIndex({ segments: [] }, "hips"), -1);
  });
});

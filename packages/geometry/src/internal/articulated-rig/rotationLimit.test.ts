import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointLimitRotation } from "@automovie/interface";

import { rotationLimit } from "./rotationLimit";

describe("rotationLimit", () => {
  test("copies a free limit", () => {
    assert.deepEqual(rotationLimit({ type: "free" }), { type: "free" });
  });

  test("copies the ranges and refuses a reversed one", () => {
    const limit: IAutoMovieJointLimitRotation = {
      type: "clinical",
      constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: { min: -20, max: 20 } },
    };
    const copied = rotationLimit(limit);
    assert.deepEqual(copied, limit);
    assert.notEqual(copied, limit);
    assert.throws(
      () => rotationLimit({ type: "clinical", constraint: { flexion: { min: 90, max: 0 }, abduction: null, twist: null } }),
      /ordered endpoints/,
    );
  });
});

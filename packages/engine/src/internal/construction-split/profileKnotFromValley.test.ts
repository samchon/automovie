
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { profileKnotFromValley } from "./profileKnotFromValley";

describe("profileKnotFromValley", () => {
  test("names a valley pair as its along and depth coordinates", () => {
    assert.deepEqual(profileKnotFromValley([3, -0.5]), { alongMm: 3, depthMm: -0.5 });
  });
});

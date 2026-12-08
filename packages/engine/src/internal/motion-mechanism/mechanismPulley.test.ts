import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { mechanismPulley } from "./mechanismPulley";

describe("mechanismPulley", () => {
  test("keeps L₁ + rL₂ constant, so the follower moves −1/r of the leader", () => {
    const result = mechanismPulley({ leader: "load", ratio: 2, offset: 0.5 });
    assert.ok(result.success);
    assert.deepEqual(result.value, { type: "ratio", leader: "load", ratio: -0.5, offset: 0.5 });
  });

  test("refuses a non-positive ratio", () => {
    const result = mechanismPulley({ leader: "load", ratio: 0 });
    assert.ok(!result.success && result.type === "ratio");
  });
});

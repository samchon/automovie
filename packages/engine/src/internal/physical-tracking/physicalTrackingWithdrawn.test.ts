import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { physicalTrackingWithdrawn } from "./physicalTrackingWithdrawn";

describe("physicalTrackingWithdrawn", () => {
  test("withdraws a target with no root or joint strength", () => {
    assert.equal(physicalTrackingWithdrawn({ strength: 0 }), true);
    assert.equal(physicalTrackingWithdrawn({ strength: 0, jointStrength: { arm: 0 } }), true);
  });

  test("keeps a target with any root or joint strength", () => {
    assert.equal(physicalTrackingWithdrawn({ strength: 0.1 }), false);
    assert.equal(physicalTrackingWithdrawn({ strength: 0, jointStrength: { arm: 0, leg: 0.3 } }), false);
  });
});

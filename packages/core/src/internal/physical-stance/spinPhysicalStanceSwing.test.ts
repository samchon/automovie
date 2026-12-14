import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { spinPhysicalStanceSwing } from "./spinPhysicalStanceSwing";

describe("spinPhysicalStanceSwing", () => {
  test("turns horizontal angular momentum into the pivot shift omega (y x L) / (m g)", () => {
    // omega / (m g) = 3 / 100.
    const s = spinPhysicalStanceSwing({ x: 1, y: 7, z: 2 }, 3, 10, 10);
    assert.ok(Math.abs(s.x + 0.06) < 1e-15 && s.y === 0 && Math.abs(s.z - 0.03) < 1e-15);
  });
});

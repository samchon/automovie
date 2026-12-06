import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { readLeggedAttitudeDegrees } from "./readLeggedAttitudeDegrees";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("readLeggedAttitudeDegrees", () => {
  test("reads the turn between two attitudes in degrees", () => {
    const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    assert.ok(Math.abs(readLeggedAttitudeDegrees(IDENTITY, quarter) - 90) <= 1e-12);
  });

  test("reads equal attitudes, and a quaternion's negation, as no turn", () => {
    assert.equal(readLeggedAttitudeDegrees(IDENTITY, IDENTITY), 0);
    assert.ok(readLeggedAttitudeDegrees(IDENTITY, { x: 0, y: 0, z: 0, w: -1 }) <= 1e-12);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nextSignedMeshTableCapacity } from "./nextSignedMeshTableCapacity";

describe("nextSignedMeshTableCapacity", () => {
  test("rounds up to a power of two through 2^30 and rejects larger requests", () => {
    const maxCapacity: number = 0x40000000;
    assert.equal(nextSignedMeshTableCapacity(0), 8);
    assert.equal(nextSignedMeshTableCapacity(8), 8);
    assert.equal(nextSignedMeshTableCapacity(9), 16);
    // Exact 2^30 control returns without overflowing signed 32-bit shifts.
    assert.equal(nextSignedMeshTableCapacity(maxCapacity), maxCapacity);
    // 2^30 + 2 previously shifted 2^30 -> -2^31 -> 0 forever.
    assert.throws(
      () => nextSignedMeshTableCapacity(maxCapacity + 2),
      RangeError,
    );
    assert.throws(() => nextSignedMeshTableCapacity(Infinity), RangeError);
  });
});

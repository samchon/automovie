import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { QUATERNION_LENGTH_TOLERANCE } from "./QUATERNION_LENGTH_TOLERANCE";
import { quaternionLength } from "./quaternionLength";

describe("quaternionLength", (): void => {
  test("measures the four components from the given place", (): void => {
    assert.equal(quaternionLength([9, 9, 0, 0, 3, 4], 2, "q"), 5);
  });

  test("keeps a quarter turn in signed 8-bit storage inside the tolerance", (): void => {
    const length: number = quaternionLength([0, 90 / 127, 0, 90 / 127], 0, "q");
    assert.ok(length > 1.002 && length < 1.003);
    assert.ok(Math.abs(length - 1) <= QUATERNION_LENGTH_TOLERANCE);
  });

  test("refuses a zero or overflowing length", (): void => {
    assert.throws((): unknown => quaternionLength([0, 0, 0, 0], 0, "nodes[2].rotation"), {
      message: "nodes[2].rotation has the length 0 and names no rotation.",
    });
    assert.throws((): unknown => quaternionLength([1.7e308, 1.7e308, 0, 0], 0, "q"), /length Infinity/u);
  });
});

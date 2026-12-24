import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { QUATERNION_LENGTH_TOLERANCE } from "./QUATERNION_LENGTH_TOLERANCE";
import { quaternionLength } from "./quaternionLength";

describe("quaternionLength", (): void => {
  test("measures the four components from the given place", (): void => {
    assert.equal(quaternionLength([9, 9, 0, 0, 3, 4], 2), 5);
  });

  test("keeps a quarter turn in signed 8-bit storage inside the tolerance", (): void => {
    const length: number = quaternionLength([0, 90 / 127, 0, 90 / 127], 0)!;
    assert.ok(length > 1.002 && length < 1.003);
    assert.ok(Math.abs(length - 1) <= QUATERNION_LENGTH_TOLERANCE);
  });

  test("finds no rotation in a zero, overflowing or unknown length", (): void => {
    for (const values of [[0, 0, 0, 0], [1.7e308, 1.7e308, 0, 0], [0, NaN, 0, 1]])
      assert.equal(quaternionLength(values, 0), null);
  });
});

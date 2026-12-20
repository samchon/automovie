import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { quaternionRowFromBasis } from "./quaternionRowFromBasis";

describe("quaternionRowFromBasis", (): void => {
  test("reads all three columns before writing a half turn over the x and y columns it was read from", (): void => {
    // Columns -Y, -X, -Z at 1, 4 and 7: the half turn about (-1, 1, 0) / sqrt 2.
    const packed: Float64Array = new Float64Array([8, 0, -1, 0, -1, 0, 0, 0, 0, -1]);
    quaternionRowFromBasis(packed, 1, 4, 7, packed, 1);
    [-Math.SQRT1_2, Math.SQRT1_2, 0, 0].forEach((value: number, index: number): void => {
      assert.ok(Math.abs(packed[index + 1]! - value) <= 16 * Number.EPSILON, `q[${index}] ${packed[index + 1]}`);
    });
    // The sentinel before the row and everything past its four entries survive.
    assert.deepEqual([packed[0], ...packed.slice(5)], [8, 0, 0, 0, 0, -1]);
  });
});

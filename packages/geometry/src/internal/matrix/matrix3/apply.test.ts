import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { apply } from "./apply";

const ROWS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 10];
const POINT: number[] = [2, -3, 4];

describe("apply", () => {
  test("multiplies each row by the column vector", () => {
    // 2 - 6 + 12, 8 - 15 + 24, 14 - 24 + 40.
    assert.deepEqual(apply(ROWS, POINT), [8, 17, 30]);
  });

  test("refuses an incomplete matrix or vector and an unrepresentable product", () => {
    assert.throws(() => apply(ROWS, POINT.slice(1)), /complete matrix/);
    assert.throws(() => apply(ROWS.slice(1), POINT), /complete matrix/);
    assert.throws(() => apply([Number.MAX_VALUE, 0, 0, 0, 1, 0, 0, 0, 1], [2, 0, 0]), /not representable/);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { multiply } from "./multiply";

const ROWS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 10];
/** Adds 2 z to x and subtracts z from y. */
const SHEAR: number[] = [1, 0, 2, 0, 1, -1, 0, 0, 1];

describe("multiply", () => {
  test("composes row-major matrices in operand order", () => {
    // Right-multiplying by the shear changes only the third column: c3 + 2 c1 - c2.
    assert.deepEqual(multiply(ROWS, SHEAR), [1, 2, 3, 4, 5, 9, 7, 8, 16]);
    // Left-multiplying changes the rows: r1 + 2 r3 and r2 - r3.
    assert.deepEqual(multiply(SHEAR, ROWS), [15, 18, 23, -3, -3, -4, 7, 8, 10]);
  });

  test("refuses incomplete operands and an unrepresentable product", () => {
    assert.throws(() => multiply(ROWS, SHEAR.slice(1)), /complete row-major matrices/);
    assert.throws(() => multiply(ROWS.slice(1), SHEAR), /complete row-major matrices/);
    assert.throws(
      () => multiply([Number.MAX_VALUE, 0, 0, 0, 1, 0, 0, 0, 1], [2, 0, 0, 0, 1, 0, 0, 0, 1]),
      /not representable/,
    );
  });
});

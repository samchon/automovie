import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { transpose } from "./transpose";

const ROWS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 10];

describe("transpose", () => {
  test("swaps row-major rows and columns", () => {
    assert.deepEqual(transpose(ROWS), [1, 4, 7, 2, 5, 8, 3, 6, 10]);
  });

  test("refuses an incomplete matrix", () => {
    assert.throws(() => transpose(ROWS.slice(1)), /complete row-major matrix/);
  });
});

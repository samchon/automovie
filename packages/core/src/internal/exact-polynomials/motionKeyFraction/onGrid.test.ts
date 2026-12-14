import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { onGrid } from "./onGrid";

describe("onGrid", () => {
  test("divides by a power of two without reducing", () => {
    assert.deepEqual(onGrid({ numerator: 3n, denominator: 4n }, 2), {
      numerator: 3n,
      denominator: 16n,
    });
  });

  test("multiplies the numerator for a negative power", () => {
    assert.deepEqual(onGrid({ numerator: 3n, denominator: 4n }, -1), {
      numerator: 6n,
      denominator: 4n,
    });
  });
});

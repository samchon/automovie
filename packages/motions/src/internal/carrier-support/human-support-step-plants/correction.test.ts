import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { correction } from "./correction";

describe("correction", () => {
  test("keeps an interval already inside", () => {
    assert.equal(correction(-0.2, 0.3, 1), 0);
    assert.equal(correction(-0.5, 0.5, 1), 0);
  });

  test("moves an overhanging interval just inside, by its overhang", () => {
    for (const [low, high, shift] of [
      [0.3, 0.7, -0.2],
      [-0.8, -0.1, 0.3],
      [0.6, 0.9, -0.4],
    ] as const) {
      const moved: number | null = correction(low, high, 1);
      assert.ok(moved !== null && Math.abs(moved - shift) < 1e-12);
      // The moved interval lies inside and touches the overhung edge.
      assert.ok(low + moved! >= -0.5 - 1e-12 && high + moved! <= 0.5 + 1e-12);
      assert.ok(
        Math.abs(low + moved! + 0.5) < 1e-12 ||
          Math.abs(high + moved! - 0.5) < 1e-12,
      );
    }
  });

  test("admits an interval as wide as its support and refuses a wider one", () => {
    assert.ok(Math.abs(correction(0, 1, 1)! - -0.5) < 1e-12);
    assert.equal(correction(0, 1.01, 1), null);
  });

  test("moves an interval inside its extent by the least distance", () => {
    assert.ok(Math.abs(correction(-0.1, 0.1, 0.4)! - 0) <= 1e-12);
    assert.ok(Math.abs(correction(-0.3, -0.1, 0.4)! - 0.1) <= 1e-12);
    assert.ok(Math.abs(correction(0.1, 0.3, 0.4)! - -0.1) <= 1e-12);
    assert.ok(Math.abs(correction(0, 0.4, 0.4)! - -0.2) <= 1e-12);
  });

  test("refuses an interval longer than its extent", () => {
    assert.equal(correction(0, 0.5, 0.4), null);
  });
});

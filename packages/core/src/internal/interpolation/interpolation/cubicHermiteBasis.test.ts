import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cubicHermiteBasis } from "./cubicHermiteBasis";

describe("cubicHermiteBasis", () => {
  test("reads each end's own value and slope and nothing of the other end", () => {
    assert.deepEqual(cubicHermiteBasis(0, 0).map((w: number): number => w + 0), [1, 0, 0, 0]);
    assert.deepEqual(cubicHermiteBasis(1, 0).map((w: number): number => w + 0), [0, 0, 1, 0]);
    assert.deepEqual(cubicHermiteBasis(0, 1).map((w: number): number => w + 0), [0, 1, 0, 0]);
    assert.deepEqual(cubicHermiteBasis(1, 1).map((w: number): number => w + 0), [0, 0, 0, 1]);
  });

  test("reproduces u^3 and its first two derivatives from its end values and slopes", () => {
    // p(0) = 0, p'(0) = 0, p(1) = 1, p'(1) = 3.
    for (const u of [0.25, 0.5, 0.875]) {
      const expected: readonly number[] = [u ** 3, 3 * u ** 2, 6 * u];
      for (const order of [0, 1, 2] as const) {
        const [, , value, slope] = cubicHermiteBasis(u, order);
        assert.equal(value + 3 * slope, expected[order]);
      }
    }
  });

  test("writes the caller's storage", () => {
    const out: [number, number, number, number] = [9, 9, 9, 9];
    assert.equal(cubicHermiteBasis(0.5, 0, out), out);
    assert.deepEqual(out, [0.5, 0.125, 0.5, -0.125]);
  });
});

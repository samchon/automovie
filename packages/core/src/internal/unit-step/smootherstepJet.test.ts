import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { smootherstepJet } from "./smootherstepJet";

describe("smootherstepJet", () => {
  test("is the endpoint-flat quintic 10u^3 - 15u^4 + 6u^5 with its two derivatives", () => {
    assert.deepEqual(smootherstepJet(0), [0, 0, 0]);
    assert.deepEqual(smootherstepJet(1), [1, 0, -0]);
    // 10/8 - 15/16 + 6/32 = 1/2; the speed peaks at 30/16 and the acceleration crosses zero.
    assert.deepEqual(smootherstepJet(0.5), [0.5, 1.875, 0]);
    // At u = 1/4: 10/64 - 15/256 + 6/1024, 30 * 9/256 and 60 * 3/32.
    assert.deepEqual(smootherstepJet(0.25), [53 / 512, 1.0546875, 5.625]);
  });

  test("is antisymmetric about one half", () => {
    for (const u of [0.125, 0.25, 0.375]) {
      const [w, d1, d2] = smootherstepJet(u);
      const [m, e1, e2] = smootherstepJet(1 - u);
      assert.ok(Math.abs(w + m - 1) <= 4 * Number.EPSILON);
      assert.ok(Math.abs(d1 - e1) <= 4 * Number.EPSILON);
      assert.ok(Math.abs(d2 + e2) <= 16 * Number.EPSILON);
    }
  });

  test("returns the derivatives of its own value", () => {
    const h: number = 1e-4;
    for (const t of [0.2, 0.35, 0.8]) {
      const [a] = smootherstepJet(t - h);
      const [b, first, second] = smootherstepJet(t);
      const [c] = smootherstepJet(t + h);
      assert.ok(Math.abs((c - a) / (2 * h) - first) <= 1e-7);
      assert.ok(Math.abs((c - 2 * b + a) / (h * h) - second) <= 1e-5);
    }
  });
});

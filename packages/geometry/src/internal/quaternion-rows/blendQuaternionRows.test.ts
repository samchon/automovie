import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { blendQuaternionRows } from "./blendQuaternionRows";

describe("blendQuaternionRows", (): void => {
  const s: number = Math.SQRT1_2;
  const eighth: number = Math.PI / 8;

  test("halves a quarter turn, and only writes its own row", (): void => {
    const out: number[] = [7, 7, 7, 7, 7];
    blendQuaternionRows([0, 0, 0, 1, 0, 0, s, s], [1, 1], out, 1);
    assert.deepEqual(out.slice(0, 3), [7, 0, 0]);
    assert.ok(Math.abs(out[3]! - Math.sin(eighth)) <= 1e-15);
    assert.ok(Math.abs(out[4]! - Math.cos(eighth)) <= 1e-15);
  });

  test("takes a row and its negative for the same rotation", (): void => {
    const out: Float64Array = new Float64Array(4);
    blendQuaternionRows([0, 0, 0, 1, -0, -0, -s, -s], [1, 1], out, 0);
    assert.ok(Math.abs(out[2]! - Math.sin(eighth)) <= 1e-15);
    assert.ok(Math.abs(out[3]! - Math.cos(eighth)) <= 1e-15);
  });

  test("lies nearer to the row with the greater weight, whatever the weights sum to", (): void => {
    // The sum of 3 (0, 1) and 1 (s, s) has the slope s / (3 + s).
    for (const factor of [1, 10]) {
      const out: Float64Array = new Float64Array(4);
      blendQuaternionRows([0, 0, 0, 1, 0, 0, s, s], [3 * factor, factor], out, 0);
      assert.ok(Math.abs(out[2]! / out[3]! - s / (3 + s)) <= 1e-15);
      assert.ok(Math.abs(Math.sqrt(out[2]! ** 2 + out[3]! ** 2) - 1) <= 1e-15);
    }
  });

  test("three quarter turns about X, Y and Z share one turn about their diagonal", (): void => {
    const out: Float64Array = new Float64Array(4);
    blendQuaternionRows([s, 0, 0, s, 0, s, 0, s, 0, 0, s, s], [1, 1, 1], out, 0);
    // The sum (s, s, s, 3 s) has the length s times the root of 12.
    for (const k of [0, 1, 2]) assert.ok(Math.abs(out[k]! - 1 / Math.sqrt(12)) <= 1e-15);
    assert.ok(Math.abs(out[3]! - 3 / Math.sqrt(12)) <= 1e-15);
  });

  test("one row stays itself", (): void => {
    const out: Float64Array = new Float64Array(4);
    blendQuaternionRows([0, 0, 0, 1], [0.25], out, 0);
    assert.deepEqual([...out], [0, 0, 0, 1]);
  });
});

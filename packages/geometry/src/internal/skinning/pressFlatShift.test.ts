import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pressFlatShift } from "./pressFlatShift";

function near(actual: Float64Array, expected: readonly number[]): void {
  for (const [k, value] of expected.entries()) assert.ok(Math.abs(actual[k]! - value) <= 1e-9, `entry ${k} is ${actual[k]} instead of ${value}`);
}

describe("pressFlatShift", () => {
  it("meets a shift that lies in the plane to which the matrix presses", () => {
    const out = new Float64Array(3);
    // Everything along x is lost, y goes to z twice as long, z goes to y.
    assert.equal(pressFlatShift(Float64Array.of(0, 0, 0, 0, 0, 1, 0, 2, 0), 0, 0, 3, 4, out, 0), true);
    near(out, [0, 2, 3]);
  });
  it("gives the nearest one, and says so, where a part of the shift stands on that plane", () => {
    const out = new Float64Array(6);
    const matrix = Float64Array.of(9, 0, 0, 0, 0, 0, 1, 0, 2, 0);
    assert.equal(pressFlatShift(matrix, 1, 5, 3, 4, out, 3), false);
    near(out, [0, 0, 0, 0, 2, 3]);
  });
  it("gives the shortest one where the matrix keeps a single line", () => {
    const out = new Float64Array(3);
    // All of x + y goes to z.
    assert.equal(pressFlatShift(Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0), 0, 0, 0, 2, out, 0), true);
    near(out, [1, 1, 0]);
  });
  it("gives nothing where the matrix keeps nothing", () => {
    const out = Float64Array.of(1, 1, 1);
    assert.equal(pressFlatShift(new Float64Array(9), 0, 0, 1, 0, out, 0), false);
    assert.deepEqual([...out], [0, 0, 0]);
  });
});

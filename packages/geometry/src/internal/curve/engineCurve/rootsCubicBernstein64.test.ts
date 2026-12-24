import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { rootsCubicBernstein64 } from "./rootsCubicBernstein64";

describe("rootsCubicBernstein64", () => {
  test("finds the root of a degree-elevated line", () => {
    // f(t) = 2t - 1 has Bernstein coefficients f(i / 3).
    const roots = rootsCubicBernstein64([-1, -1 / 3, 1 / 3, 1]);
    assert.equal(roots.length, 1);
    assert.ok(Math.abs(roots[0]! - 0.5) < 1e-15);
  });

  test("finds the three roots of (t - 1/4)(t - 1/2)(t - 3/4)", () => {
    // Its power form t^3 - 1.5 t^2 + 0.6875 t - 0.09375 has Bernstein
    // coefficients d, d + c/3, d + 2c/3 + b/3, a + b + c + d.
    const [a, b, c, d] = [1, -1.5, 0.6875, -0.09375];
    const roots = rootsCubicBernstein64([d, d + c / 3, d + (2 * c) / 3 + b / 3, a + b + c + d]);
    assert.equal(roots.length, 3);
    [0.25, 0.5, 0.75].forEach((r, i) => assert.ok(Math.abs(roots[i]! - r) < 1e-12));
  });

  test("finds the same roots at any size of the coefficients and tells close ones apart", () => {
    const q: number[] = [-0.09375, 0.13541666666666666, -0.13541666666666666, 0.09375];
    for (const scale of [2 ** -400, 2 ** -40, 2 ** 40, 2 ** 400])
      assert.deepEqual(rootsCubicBernstein64(q.map((v) => v * scale)), rootsCubicBernstein64(q));
    // (t - 2^-20)(t - 2^-19), two roots a millionth apart.
    const [r, s] = [2 ** -20, 2 ** -19];
    const roots = rootsCubicBernstein64([r * s, r * s - (r + s) / 3, r * s - (2 * (r + s)) / 3 + 1 / 3, r * s - (r + s) + 1]);
    assert.ok(roots.length === 2 && roots.every((t) => Math.abs((t - r) * (t - s)) < 1e-14));
    // A double root is one root.
    assert.equal(rootsCubicBernstein64([0.25, -1 / 12, -1 / 12, 0.25]).length, 1);
  });

  test("reports end roots and nothing for a zero or rootless cubic", () => {
    assert.deepEqual(rootsCubicBernstein64([0, 1, 1, 1]), [0]);
    assert.deepEqual(rootsCubicBernstein64([1, 1, 1, 0]), [1]);
    assert.deepEqual(rootsCubicBernstein64([1, 1, 1, 1]), []);
    assert.deepEqual(rootsCubicBernstein64([0, 0, 0, 0]), []);
  });
});

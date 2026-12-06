import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { smoothLimit } from "./smoothLimit";

// Regular valence-4 ring on z = x^2 + y^2: edges on the axes, diagonals between them, counter-clockwise.
const paraboloid = (sharpness: number[] = [0, 0, 0, 0]) => ({
  centre: [0, 0, 0],
  edges: [1, 0, 1, 0, 1, 1, -1, 0, 1, 0, -1, 1],
  diagonals: [1, 1, 2, -1, 1, 2, -1, -1, 2, 1, -1, 2],
  sharpness,
});
const near = (actual: readonly number[], expected: readonly number[], tolerance: number = 1e-15): void =>
  assert.ok(actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]!) <= tolerance), actual + " vs " + expected);

describe("smoothLimit", () => {
  test("applies the bicubic B-spline vertex mask (16, 4, 1) / 36 at a regular vertex", () => {
    // B-splines reproduce x^2 + 1/3 from samples of x^2, so the apex rises to 2/3.
    const limit = smoothLimit(paraboloid());
    near(limit.position, [0, 0, 2 / 3]);
    assert.ok(Math.abs(limit.normal[0]!) <= 1e-12 && Math.abs(limit.normal[1]!) <= 1e-12 && limit.normal[2]! > 0);
  });

  test("keeps a symmetric planar ring of any valence at its centre with the plane normal", () => {
    for (const n of [3, 5, 6]) {
      const edges: number[] = [];
      const diagonals: number[] = [];
      for (let i: number = 0; i < n; ++i) {
        const angle: number = (2 * Math.PI * i) / n;
        const half: number = angle + Math.PI / n;
        edges.push(Math.cos(angle), Math.sin(angle), 0);
        diagonals.push(1.5 * Math.cos(half), 1.5 * Math.sin(half), 0);
      }
      const limit = smoothLimit({ centre: [0, 0, 0], edges, diagonals, sharpness: new Array<number>(n).fill(0) });
      near(limit.position, [0, 0, 0], 1e-15);
      assert.ok(Math.abs(limit.normal[0]!) <= 1e-12 && Math.abs(limit.normal[1]!) <= 1e-12 && limit.normal[2]! > 0);
    }
  });
});

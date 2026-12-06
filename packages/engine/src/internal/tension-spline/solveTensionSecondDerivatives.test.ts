import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveTensionSecondDerivatives } from "./solveTensionSecondDerivatives";

describe("solveTensionSecondDerivatives", () => {
  test("solves the natural cubic spline of a peak", () => {
    // Knot 1's row: (1/6) 0 + (2/3) M1 + (1/6) 0 = (0 - 1) - (1 - 0), M1 = -3.
    const m: number[] = solve([0, 1, 2], [0, 1, 0], 0, 0);
    assert.equal(m[0], 0);
    assert.equal(m[2], 0);
    assert.ok(Math.abs(m[1]! + 3) <= 1e-15);
  });

  test("solves the natural cubic spline of a step by its symmetry", () => {
    // Rows (2/3) M1 + (1/6) M2 = 1 and (1/6) M1 + (2/3) M2 = -1 give M1 = 2.
    const m: number[] = solve([0, 1, 2, 3], [0, 0, 1, 1], 0, 0);
    assert.deepEqual([m[0], m[3]], [0, 0]);
    assert.ok(Math.abs(m[1]! - 2) <= 1e-15);
    assert.ok(Math.abs(m[2]! + 2) <= 1e-15);
  });

  test("solves a periodic cubic spline by the cyclic correction", () => {
    // Samples 0, 1, 0, -1 over period 4 have y[i-1] + y[i+1] = 0, so M = c y
    // with (2/3) c = -2.
    const m: number[] = solve([0, 1, 2, 3], [0, 1, 0, -1], 4, 0);
    for (const [index, y] of [0, 1, 0, -1].entries())
      assert.ok(Math.abs(m[index]! + 3 * y) <= 1e-14);
  });

  test("solves a periodic spline under tension", () => {
    // The same samples at tension 1 give 2 (coth(1) - 1) c = -2.
    const own: number = 0.3130352854993313;
    const m: number[] = solve([0, 1, 2, 3], [0, 1, 0, -1], 4, 1);
    for (const [index, y] of [0, 1, 0, -1].entries())
      assert.ok(Math.abs(m[index]! + y / own) <= 1e-13);
  });

  test("solves the two-knot periodic system directly", () => {
    // Each knot's neighbours are both the other knot:
    // (2/3) M0 + (1/3) M1 = 2 and (1/3) M0 + (2/3) M1 = -2.
    const m: number[] = solve([0, 1], [0, 1], 2, 0);
    assert.ok(Math.abs(m[0]! - 6) <= 1e-14);
    assert.ok(Math.abs(m[1]! + 6) <= 1e-14);
  });
});

function solve(
  xs: number[],
  ys: number[],
  period: number,
  tension: number,
): number[] {
  const n: number = xs.length;
  const m: Float64Array = new Float64Array(n);
  const scratch: Float64Array = new Float64Array(7 * n + 17);
  solveTensionSecondDerivatives(xs, ys, n, period, tension, m, scratch);
  return [...m];
}

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareEqualityQuadraticProgram } from "./prepareEqualityQuadraticProgram";
import { solveQuadraticProgram } from "./solveQuadraticProgram";

describe("prepareEqualityQuadraticProgram", () => {
  const near = (actual: readonly number[], expected: readonly number[]) =>
    expected.forEach((value: number, index: number) =>
      assert.ok(Math.abs(actual[index]! - value) < 1e-6),
    );

  test("solves each right-hand side on one prepared factor", () => {
    // min x^2 + y^2 subject to x + y = r is x = y = r / 2.
    const solve = prepareEqualityQuadraticProgram({
      diagonal: [2, 2],
      linear: [0, 0],
      rows: [{ indices: [0, 1], weights: [1, 1], lower: 0, upper: 0 }],
    });
    const two = solve([2]);
    assert.equal(two.status, 1);
    near(two.primal, [1, 1]);
    const four = solve([4]);
    assert.equal(four.status, 1);
    near(four.primal, [2, 2]);
    assert.ok(four.maximumViolation < 1e-6);
  });

  test("measures against the snapshot, not later edits of the input", () => {
    const weights = [1, 1];
    const solve = prepareEqualityQuadraticProgram({
      diagonal: [2, 2],
      linear: [0, 0],
      rows: [{ indices: [0, 1], weights, lower: 0, upper: 0 }],
    });
    weights[1] = 100;
    const result = solve([2]);
    near(result.primal, [1, 1]);
    assert.ok(result.maximumViolation < 1e-6);
  });

  test("matches the general solve at each endpoint against a fixed snapshot", () => {
    // min x^2 / 2 + 2 y^2 - 2 x + y on 3 (x + y) = 3 t: stationarity gives
    // x = 0.6 + 0.8 t, y = -0.6 + 0.2 t and multiplier (1.4 - 0.8 t) / 3.
    const diagonal = [1, 4];
    const weights = [3, 3];
    const solve = prepareEqualityQuadraticProgram({
      diagonal,
      linear: [-2, 1],
      rows: [{ indices: [0, 1], weights, lower: 0, upper: 0 }],
    });
    diagonal[0] = 16;
    weights[1] = 2;
    for (const endpoint of [2, -1, 0, 2]) {
      const bound = 3 * endpoint;
      const result = solve([bound]);
      const original = solveQuadraticProgram({
        diagonal: [1, 4],
        linear: [-2, 1],
        rows: [{ indices: [0, 1], weights: [3, 3], lower: bound, upper: bound }],
      });
      assert.equal(result.status, 1, `endpoint ${endpoint} status`);
      assert.ok(Math.abs(result.primal[0]! - (0.6 + 0.8 * endpoint)) < 1e-6, `endpoint ${endpoint} x`);
      assert.ok(Math.abs(result.primal[1]! - (-0.6 + 0.2 * endpoint)) < 1e-6, `endpoint ${endpoint} y`);
      assert.ok(result.maximumViolation < 1e-7 && result.stationarityResidual < 1e-7, `endpoint ${endpoint} residuals`);
      assert.deepEqual(result.iterations, original.iterations, `endpoint ${endpoint} iterations`);
      assert.ok(Math.abs(result.dual[0]! - (1.4 - 0.8 * endpoint) / 3) < 1e-7, `endpoint ${endpoint} dual`);
      assert.ok(Math.abs(result.objective - original.objective) < 1e-9, `endpoint ${endpoint} objective`);
      // A caller's edit of one result must not reach the next solve.
      result.primal[0] = 999;
      result.dual[0] = 999;
    }
    assert.throws(() => solve([]), /dimensions/);
  });

  test("rejects an interval row at preparation", () => {
    assert.throws(
      () =>
        prepareEqualityQuadraticProgram({
          diagonal: [2],
          linear: [0],
          rows: [{ indices: [0], weights: [1], lower: 0, upper: 1 }],
        }),
      /finite equality rows/,
    );
  });

  test("rejects a right-hand side of the wrong length or size", () => {
    const solve = prepareEqualityQuadraticProgram({
      diagonal: [2],
      linear: [0],
      rows: [{ indices: [0], weights: [1], lower: 0, upper: 0 }],
    });
    assert.throws(() => solve([1, 2]), /dimensions must agree/);
    assert.throws(() => solve([1e30]), /smaller than 1e30/);
  });
});

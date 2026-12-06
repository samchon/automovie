import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";
import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { solveQuadraticInterior } from "./solveQuadraticInterior";

describe("solveQuadraticInterior", () => {
  const solve = (lower: number[], upper: number[]) => {
    const data = equilibrateQuadraticCoefficients(
      createQuadraticConicProgram({
        diagonal: [2],
        linear: [-4],
        columns: [0, lower.length],
        rowIndices: lower.map((_: number, row: number) => row),
        values: lower.map(() => 1),
        lower,
        upper,
      }),
    );
    return solveQuadraticInterior(
      data,
      new Float64Array(data.n + 2 * data.m),
      lower.length,
    );
  };

  test("solves to the active bound with its multiplier", () => {
    // min x^2 - 4 x subject to x <= 1: x = 1, priced by |y| = 2.
    const result = solve([-QUADRATIC_INFINITY], [1]);
    assert.equal(result.status, 1);
    assert.ok(Math.abs(result.primal[0]! - 1) < 1e-6);
    assert.ok(Math.abs(Math.abs(result.dual[0]!) - 2) < 1e-6);
    assert.ok(Math.abs(result.objective - -3) < 1e-6);
    assert.ok(result.iterations > 0);
  });

  test("reaches the unconstrained minimum past an inactive bound", () => {
    // x = 2 lies inside x <= 5, so the row carries no price.
    const result = solve([-QUADRATIC_INFINITY], [5]);
    assert.equal(result.status, 1);
    assert.ok(Math.abs(result.primal[0]! - 2) < 1e-6);
    assert.ok(Math.abs(result.dual[0]!) < 1e-6);
  });

  test("certifies primal infeasibility of crossed rows", () => {
    // x >= 2 and x <= 1 cannot both hold.
    const result = solve([2, -QUADRATIC_INFINITY], [QUADRATIC_INFINITY, 1]);
    assert.equal(result.status, 2);
  });
});

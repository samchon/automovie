import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import { solveQuadraticKernel } from "./solveQuadraticKernel";

describe("solveQuadraticKernel", () => {
  test("solves a bound-active scalar program", () => {
    // min x^2 - 4 x subject to x <= 1: the bound holds x = 1, and
    // stationarity 2 x - 4 + y = 0 prices it at y = 2.
    const result = solveQuadraticKernel({
      diagonal: [2],
      linear: [-4],
      columns: [0, 1],
      rowIndices: [0],
      values: [1],
      lower: [-QUADRATIC_INFINITY],
      upper: [1],
    });
    assert.equal(result.status, 1);
    assert.ok(Math.abs(result.primal[0]! - 1) < 1e-6);
    assert.ok(Math.abs(Math.abs(result.dual[0]!) - 2) < 1e-6);
  });

  test("refuses zero variables with undefined diagnostics", () => {
    const result = solveQuadraticKernel({
      diagonal: [],
      linear: [],
      columns: [0],
      rowIndices: [],
      values: [],
      lower: [0, 0],
      upper: [1, 1],
    });
    assert.equal(result.status, -1);
    assert.deepEqual(result.primal, []);
    assert.equal(result.dual.length, 2);
    assert.ok(result.dual.every(Number.isNaN));
    assert.ok(Number.isNaN(result.objective));
  });
});

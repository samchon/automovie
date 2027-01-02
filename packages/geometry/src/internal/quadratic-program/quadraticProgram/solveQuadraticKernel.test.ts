import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import { solveQuadraticKernel } from "./solveQuadraticKernel";

describe("solveQuadraticKernel", () => {
  test("solves a bound-active scalar program with its signed multiplier", () => {
    // min x^2 - 4 x subject to x <= 1: the bound holds x = 1, and
    // stationarity 2 x - 4 + y = 0 prices it at y = +2.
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
    assert.ok(Math.abs(result.dual[0]! - 2) < 1e-6, `signed dual ${result.dual[0]}`);
    assert.ok(Math.abs(result.dual[0]! * (1 - result.primal[0]!)) < 1e-6, "complementarity");
    // Inactive control: the free minimum x = 2 lies inside x <= 5 and carries no price.
    const inactive = solveQuadraticKernel({
      diagonal: [2], linear: [-4], columns: [0, 1], rowIndices: [0], values: [1],
      lower: [-QUADRATIC_INFINITY], upper: [5],
    });
    assert.equal(inactive.status, 1);
    assert.ok(Math.abs(inactive.primal[0]! - 2) < 1e-6);
    assert.ok(Math.abs(inactive.dual[0]!) < 1e-6);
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

  test("reports a negative setup status and leaves the next solve intact", () => {
    const setup = solveQuadraticKernel({
      diagonal: [],
      linear: [],
      columns: [0],
      rowIndices: [],
      values: [],
      lower: [],
      upper: [],
    });
    assert.ok(setup.status < 0);
    // The next call starts from fresh memory: min x^2 / 2 is solved at 0.
    const next = solveQuadraticKernel({
      diagonal: [1],
      linear: [0],
      columns: [0, 0],
      rowIndices: [],
      values: [],
      lower: [],
      upper: [],
    });
    assert.equal(next.status, 1);
    assert.ok(Math.abs(next.primal[0]!) < 1e-6);
  });
});

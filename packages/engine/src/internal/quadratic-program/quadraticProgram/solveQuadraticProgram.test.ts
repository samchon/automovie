import type { IAutoMovieQuadraticRow, IAutoMovieSolveQuadraticProgram } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { solveQuadraticProgram } from "./solveQuadraticProgram";

/**
 * The feasible-direction subproblem of a curved boundary x^2 - y < 0 at the
 * origin: minimize (d1^2 + d2^2) / 2 + gamma subject to -d1 <= gamma and
 * -d2 <= gamma.
 */
const CURVED: IAutoMovieSolveQuadraticProgram.IInput = {
  diagonal: [1, 1, 0],
  linear: [0, 0, 1],
  rows: [row([0, 2], [-1, -1]), row([1, 2], [-1, -1])],
};

describe("solveQuadraticProgram", () => {
  test("finds the feasible direction of a curved boundary with a KKT certificate", () => {
    const d = certified(CURVED);
    // d1 = d2 = -gamma, and (d1^2 + d2^2) / 2 + gamma is least at -gamma = 1/2.
    close(d.primal, [0.5, 0.5, -0.5], 1e-6);
    close([d.objective], [-0.25], 1e-6);
    for (const step of [0.25, 0.5, 1])
      assert.ok((step * d.primal[0]!) ** 2 - step * d.primal[1]! < 0, `step ${step} stays inside`);
  });

  test("keeps the optimum when rows are reordered, duplicated and scaled", () => {
    const d = certified(CURVED);
    const equivalent = certified({ ...CURVED, rows: [CURVED.rows[1]!, row([0, 2], [-2, -2]), CURVED.rows[0]!] });
    close(equivalent.primal, d.primal, 1e-6);
  });

  test("gives a zero direction with equal multipliers at a normal optimum", () => {
    // F = x with g = -x <= 0: the gradient splits evenly over both rows.
    const normal = certified({
      diagonal: [1, 0],
      linear: [0, 1],
      rows: [row([0, 1], [1, -1]), row([0, 1], [-1, -1])],
    });
    close(normal.primal, [0, 0], 1e-4);
    close(normal.dual, [0.5, 0.5], 1e-6);
  });

  test("puts the whole multiplier on the constraint at an abnormal singleton", () => {
    // F = -x with g = x^2 <= 0: the objective multiplier is zero.
    const abnormal = certified({
      diagonal: [1, 0],
      linear: [0, 1],
      rows: [row([0, 1], [-1, -1]), row([1], [-1])],
    });
    close(abnormal.primal, [0, 0], 1e-4);
    close(abnormal.dual, [0, 1], 1e-4);
  });
});

function row(indices: number[], weights: number[]): IAutoMovieQuadraticRow {
  return { indices, weights, lower: null, upper: 0 };
}

/** Solve, then check primal feasibility, dual sign, complementarity and stationarity. */
function certified(problem: IAutoMovieSolveQuadraticProgram.IInput): IAutoMovieSolveQuadraticProgram.IResult {
  const result = solveQuadraticProgram(problem);
  assert.equal(result.status, 1);
  const gradient: number[] = result.primal.map(
    (x: number, i: number): number => problem.diagonal[i]! * x + problem.linear[i]!,
  );
  problem.rows.forEach((r: IAutoMovieQuadraticRow, at: number): void => {
    const activity: number = r.indices.reduce(
      (sum: number, i: number, k: number): number => sum + r.weights[k]! * result.primal[i]!,
      0,
    );
    assert.ok(activity - r.upper! <= 1e-7, `row ${at} feasible`);
    assert.ok(result.dual[at]! >= -1e-7, `row ${at} dual sign`);
    assert.ok(Math.abs(result.dual[at]! * (activity - r.upper!)) <= 1e-7, `row ${at} complementary`);
    r.indices.forEach((i: number, k: number): void => {
      gradient[i]! += r.weights[k]! * result.dual[at]!;
    });
  });
  for (const g of gradient) assert.ok(Math.abs(g) <= 1e-7, `stationary: ${g}`);
  return result;
}

function close(actual: readonly number[], expected: readonly number[], tolerance: number): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void => {
    assert.ok(Math.abs(value - expected[i]!) <= tolerance, `component ${i}: ${value}`);
  });
}

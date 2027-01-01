import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import { solveQuadraticProgram } from "./solveQuadraticProgram";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";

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

  test("solves small programs to their Lagrange and completed-square optima", () => {
    const sum = interval([0, 1], [1, 1], 1, null);
    // Equal curvatures split x0 + x1 >= 1 evenly; curvatures 1 and 4 split it
    // 4 : 1, and a cap x0 <= 0.6 moves the rest to x1.
    solved("equal split", solveQuadraticProgram({ diagonal: [1, 1], linear: [0, 0], rows: [sum] }), [0.5, 0.5]);
    solved("fourfold", solveQuadraticProgram({ diagonal: [1, 4], linear: [0, 0], rows: [sum] }), [0.8, 0.2]);
    solved(
      "capped",
      solveQuadraticProgram({ diagonal: [1, 4], linear: [0, 0], rows: [sum, interval([0], [1], 0, 0.6)] }),
      [0.6, 0.4],
    );
    // Without rows, x_i = -q_i / d_i.
    solved("centre", solveQuadraticProgram({ diagonal: [2, 8], linear: [-6, 16], rows: [] }), [3, -2]);
    // Zero curvature with q = -1 runs to the upper bound; the empty and
    // zero-weight rows bind nothing.
    solved(
      "linear",
      solveQuadraticProgram({
        diagonal: [0],
        linear: [-1],
        rows: [interval([0], [1], 0, 2), interval([], [], null, null), interval([0], [0], -1, 1)],
      }),
      [2],
    );
    solved("fixed", solveQuadraticProgram({ diagonal: [1], linear: [0], rows: [interval([0], [1], 2, 2)] }), [2]);
    solved("square", solveQuadraticProgram({ diagonal: [1], linear: [2], rows: [interval([0], [1], null, 10)] }), [-2]);
    // x0 + x1 = 3 with curvatures 1, 4 splits 2.4, 0.6, inside x0 >= 1 and x1 <= 2.
    solved(
      "mixed rows",
      solveQuadraticProgram({
        diagonal: [1, 4],
        linear: [0, 0],
        rows: [interval([0], [1], 1, null), interval([0, 1], [1, 1], 3, 3), interval([1], [1], null, 2)],
      }),
      [2.4, 0.6],
    );
  });

  test("repeats a solve without sharing results or editing the input", () => {
    const input: IAutoMovieSolveQuadraticProgram.IInput = {
      diagonal: [1, 4],
      linear: [0, 0],
      rows: [interval([0, 1], [1, 1], 1, null)],
      initial: [1, 1],
    };
    const before = JSON.stringify(input);
    const first = solveQuadraticProgram(input);
    solved("first", first, [0.8, 0.2]);
    assert.deepEqual(solveQuadraticProgram(input), first, "repeat");
    first.primal[0] = 999;
    first.dual[0] = 999;
    solved("after overwrite", solveQuadraticProgram(input), [0.8, 0.2]);
    assert.equal(JSON.stringify(input), before, "input kept");
  });

  test("solves a 2048-variable equality chain with a closed dual gap", () => {
    // Every x_i equals its neighbour, so each minimizes x^2 / 2 - 2 x at 2.
    const size = 2048;
    const chain = solveQuadraticProgram({
      diagonal: new Array<number>(size).fill(1),
      linear: new Array<number>(size).fill(-2),
      rows: [
        ...Array.from({ length: size - 1 }, (_: unknown, i: number) => interval([i, i + 1], [1, -1], 0, 0)),
        ...Array.from({ length: size }, (_: unknown, i: number) => interval([i], [1], -10, 10)),
      ],
    });
    solved("chain", chain, new Array<number>(size).fill(2), 1e-7);
    assert.ok(Math.abs(chain.objective + 2 * size) < 1e-7, "chain objective");
    assert.ok(Math.abs(chain.objective - chain.dualObjective) < 1e-5, "chain dual gap");
  });

  test("certifies primal infeasibility with a Farkas witness and unboundedness with a ray", () => {
    // x >= 2 and x <= 1 contradict: y0 < 0 < y1 with y0 + y1 = 0 and 2 y0 + y1 < 0.
    const infeasible = solveQuadraticProgram({
      diagonal: [1],
      linear: [0],
      rows: [interval([0], [1], 2, null), interval([0], [1], null, 1)],
    });
    assert.equal(infeasible.status, 2);
    assert.ok(infeasible.dual[0]! < -0.1 && infeasible.dual[1]! > 0.1, "signed multipliers");
    assert.ok(Math.abs(infeasible.dual[0]! + infeasible.dual[1]!) < 1e-7, "witness cancels the row");
    assert.ok(2 * infeasible.dual[0]! + infeasible.dual[1]! < -0.1, "witness separates the bounds");
    // Minimizing -x without a cap descends along x > 0.
    const unbounded = solveQuadraticProgram({ diagonal: [0], linear: [-1], rows: [] });
    assert.equal(unbounded.status, 3);
    assert.ok(unbounded.primal[0]! > 0.1, "descent ray");
  });

  test("binds a near-parallel contact row at the box corner in either order", () => {
    // In the unit box, x + e y >= 1 + e admits only x = y = 1, where the
    // objective (1 + 4) / 2 is 2.5.
    function contact(e: number, gap: number, first: boolean): IAutoMovieSolveQuadraticProgram.IResult {
      const box = [interval([0], [1], 0, 1), interval([1], [1], 0, 1)];
      const touch = interval([0, 1], [1, e], 1 + e + gap, null);
      return solveQuadraticProgram({ diagonal: [1, 4], linear: [0, 0], rows: first ? [touch, ...box] : [...box, touch] });
    }
    for (const e of [1, 1e-2, 1e-4, 1e-6, 1e-8])
      for (const order of [false, true]) {
        const r = contact(e, 0, order);
        assert.equal(r.status, 1, `corner ${e}/${order} status ${JSON.stringify({
          result: r, reversed: r.status === 1 ? undefined : contact(e, 0, !order),
        })}`);
        assert.ok(r.primal.every((v: number): boolean => Math.abs(v - 1) < 1e-7), `corner ${e}/${order} optimum`);
        assert.ok(r.maximumViolation < 1e-8, `corner ${e}/${order} feasible`);
        assert.ok(Math.abs(r.objective - 2.5) < 1e-7, `corner ${e}/${order} objective`);
        assert.ok(Math.abs(r.objective - r.dualObjective) < 1e-7, `corner ${e}/${order} dual gap`);
      }
    // With e = 0 the row only needs x = 1, so y relaxes to 0.
    const free = contact(0, 0, false);
    assert.equal(free.status, 1);
    assert.ok(Math.abs(free.primal[0]! - 1) < 1e-7 && Math.abs(free.primal[1]!) < 1e-4, "zero coefficient");
    assert.equal(contact(1, 0.1, false).status, 2, "gap infeasible");
  });

  test("refuses malformed programs and still solves the next valid one", () => {
    const valid: IAutoMovieSolveQuadraticProgram.IInput = { diagonal: [1], linear: [0], rows: [] };
    function refused(patch: Partial<IAutoMovieSolveQuadraticProgram.IInput>, message: RegExp): void {
      assert.throws(() => solveQuadraticProgram({ ...valid, ...patch }), message);
      assert.equal(solveQuadraticProgram(valid).status, 1, "valid survives");
    }
    refused({ diagonal: [], linear: [] }, /dimensions/);
    refused({ diagonal: new Array<number>(0x80000000) }, /dimensions/);
    refused({ rows: new Array<IAutoMovieQuadraticRow>(0x80000000) }, /dimensions/);
    refused({ linear: [] }, /dimensions/);
    refused({ initial: [] }, /dimensions/);
    refused({ diagonal: [-1] }, /nonnegative/);
    for (const value of [1e30, -1e30]) refused({ linear: [value] }, /smaller than 1e30/);
    const equality = interval([0], [1], 0, 0);
    refused({ rows: [{ ...equality, weights: [] }] }, /dimensions/);
    for (const indices of [[-1], [1], [0, 0]])
      refused({ rows: [{ ...equality, indices, weights: indices.map((): number => 1) }] }, /indices/);
    refused({ rows: [{ ...equality, lower: 1 }] }, /ordered/);
    refused({ rows: [{ ...equality, lower: -Infinity }] }, /smaller than 1e30/);
    refused({ rows: [{ ...equality, upper: Infinity }] }, /smaller than 1e30/);
    assert.equal(
      solveQuadraticProgram({ diagonal: [0], linear: [0], rows: [interval([0], [1], -1e29, 1e29)] }).status,
      1,
      "bounds below the sentinel",
    );
    assert.equal(solveQuadraticProgram({ ...valid, rows: [equality], initial: [0] }).status, 1, "equality with initial");
  });
});

function row(indices: number[], weights: number[]): IAutoMovieQuadraticRow {
  return { indices, weights, lower: null, upper: 0 };
}

function interval(
  indices: number[],
  weights: number[],
  lower: number | null,
  upper: number | null,
): IAutoMovieQuadraticRow {
  return { indices, weights, lower, upper };
}

/** Check status 1, the optimum within `e`, and residuals under 1e-7. */
function solved(
  label: string,
  result: IAutoMovieSolveQuadraticProgram.IResult,
  expected: readonly number[],
  e: number = 1e-6,
): void {
  assert.equal(result.status, 1, `${label} status`);
  assert.equal(result.primal.length, expected.length, `${label} dimension`);
  result.primal.forEach((v: number, i: number): void => {
    assert.ok(Math.abs(v - expected[i]!) < e, `${label} optimum ${i}: ${v}`);
  });
  assert.ok(result.maximumViolation < 1e-7, `${label} feasible`);
  assert.ok(result.stationarityResidual < 1e-7, `${label} stationary`);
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

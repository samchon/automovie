import type {
  AutoMovieGeometrySparseQuadratic,
} from "../../math/optimization/AutoMovieGeometrySparseQuadratic";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareKktFactor } from "./prepareKktFactor";
import { prepareSparseQuadratic } from "./prepareSparseQuadratic";

describe("sparse quadratic program", () => {
  test("orders only changed conic slots and refreshes numeric signs, sources and equality diagonals", () => {
    // Rows 0 and 1 touch x, row 2 touches y. Swapping the first two
    // changes the coefficient source but leaves the conic CSC unchanged.
    const a = [1, 2, 1];
    const pattern = {
      hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [2, 0.25, 3] },
      constraints: { rows: 3, columns: 2, start: [0, 2, 3], index: [0, 1, 2], value: a },
    };
    let symbolic = 0;
    let numeric = 0;
    const solver = prepareSparseQuadratic(pattern, (data) => {
      ++symbolic;
      const bind = prepareKktFactor(data);
      return (coefficients) => {
        ++numeric;
        return bind(coefficients);
      };
    });
    const counts: number[][] = [];
    const free = [-Infinity, Infinity] as const;
    const upper = [-Infinity, 1] as const;
    const lower = [2, Infinity] as const;
    const fixed = [1, 1] as const;
    const box = [-1, 2] as const;
    for (const [first, second, third, value] of [
      [upper, free, free, 1], [lower, free, free, 1], [fixed, free, free, 1],
      [free, fixed, free, 1], [free, fixed, free, 2], [free, fixed, free, 2],
      [free, free, fixed, 1], [fixed, free, free, 1],
      [upper, free, fixed, 1], [fixed, free, upper, 1],
      [box, free, free, 1], [upper, free, free, 1],
    ] as const) {
      a[1] = value * 2;
      const bounds = [first, second, third];
      const problem = {
        ...pattern, linear: [-4, -1],
        lower: bounds.map(([lo]) => lo), upper: bounds.map(([, hi]) => hi),
      };
      const got = solver.solve(problem);
      assert.deepEqual(got, prepareSparseQuadratic(pattern).solve(problem));
      assert.ok(got.success);
      counts.push([symbolic, numeric]);
    }
    assert.deepEqual(counts, [
      [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 5],
      [2, 6], [3, 7], [4, 8], [5, 9], [6, 10], [7, 11],
    ]);
  });

  test("ignores free coefficients until a new equality selects their row", () => {
    // Clarabel.rs b6aa042, tests/data_updating.rs compares a changed
    // matrix with a fresh solve. Here the row swap preserves both counts.
    const coefficients: number[] = [1, 2, 1, 1];
    let reads: number = 0;
    let slope: number = 2;
    Object.defineProperty(coefficients, 1, {
      get(): number {
        reads++;
        return slope;
      },
    });
    const p: number[] = [4, 1, 2];
    const bound: number[] = [3, -Infinity];
    const upper: number[] = [3, Infinity];
    const problem: AutoMovieGeometrySparseQuadratic.IProblem = {
      hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: p },
      constraints: { rows: 2, columns: 2, start: [0, 2, 4], index: [0, 1, 0, 1], value: coefficients },
      linear: [-6, -1],
      lower: bound,
      upper,
    };
    const { solve }: AutoMovieGeometrySparseQuadratic.IPrepared =
      prepareSparseQuadratic(problem);
    // Eliminate y = 3 - x. The cost is 2x² - 8x + 6.
    solved(solve(problem), [2, 1], -2);
    slope = 3;
    solved(solve(problem), [2, 1], -2);
    assert.equal(reads, 0);

    bound[0] = -Infinity;
    upper[0] = Infinity;
    bound[1] = upper[1] = 4;
    // Eliminate y = 4 - slope*x. With slope 3 the cost is 8x² - 23x + 12.
    // Removing the cross term gives 11x² - 27x + 12. With slope 2 and
    // the cross term restored the cost is 4x² - 16x + 12.
    for (const [a, cross, x, y, cost] of [
      [3, 1, 23 / 16, -5 / 16, -145 / 32],
      [3, 0, 27 / 22, 7 / 22, -201 / 44],
      [3, 1, 23 / 16, -5 / 16, -145 / 32],
      [2, 1, 2, 0, -4],
    ] as const) {
      slope = a;
      p[1] = cross;
      solved(solve(problem), [x, y], cost);
      solved(prepareSparseQuadratic(problem).solve(problem), [x, y], cost);
    }
  });

  test("reads each cost coefficient once per update, including a changed suffix", () => {
    let reads: number = 0;
    let price: number = -4;
    const linear: number[] = [-6, price];
    Object.defineProperty(linear, 1, {
      get(): number {
        reads++;
        return price;
      },
    });
    const problem: AutoMovieGeometrySparseQuadratic.IProblem = {
      hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [4, 1, 2] },
      constraints: { rows: 1, columns: 2, start: [0, 1, 2], index: [0, 0], value: [1, 1] },
      linear,
      lower: [3],
      upper: [3],
    };
    const { solve }: AutoMovieGeometrySparseQuadratic.IPrepared =
      prepareSparseQuadratic(problem);
    // With y = 3 - x, the two costs are 2x² - 5x - 3 and 2x² - 8x + 6.
    for (const [q, x, y, cost] of [
      [-4, 1.25, 1.75, -6.125],
      [-1, 2, 1, -2],
      [-1, 2, 1, -2],
      [-4, 1.25, 1.75, -6.125],
    ] as const) {
      price = q;
      reads = 0;
      solved(solve(problem), [x, y], cost);
      assert.equal(reads, 1);
    }
  });

  test("reuses one pattern when fixed rows open, flip sides, clear and return", () => {
    const column: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 1, columns: 1, start: [0, 1], index: [0], value: [1] };
    const data: Omit<AutoMovieGeometrySparseQuadratic.IProblem, "lower" | "upper"> = { hessian: { ...column, value: [2] }, constraints: column, linear: [-6] };
    const { solve }: AutoMovieGeometrySparseQuadratic.IPrepared = prepareSparseQuadratic(data);
    // The objective is (x - 3)² - 9. Each answer is the nearest permitted point.
    for (const [lower, upper, x, cost] of [
      [1, 1, 1, -5],
      [1, 5, 3, -9],
      [4, 4, 4, -8],
      [-Infinity, 2, 2, -8],
      [4, Infinity, 4, -8],
      [-Infinity, Infinity, 3, -9],
      [-Infinity, 2, 2, -8],
    ]) {
      solved(solve({ ...data, lower: [lower!], upper: [upper!] }), [x!], cost!);
    }
  });

  test("adopts in-place Hessian, constraint and objective updates on an existing binding", () => {
    const p: number[] = [2];
    const a: number[] = [1];
    const linear: number[] = [-6];
    const hessian: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 1, columns: 1, start: [0, 1], index: [0], value: p };
    const constraints: AutoMovieGeometrySparseQuadratic.IMatrix = { ...hessian, value: a };
    const data: AutoMovieGeometrySparseQuadratic.IProblem = { hessian, constraints, linear, lower: [0], upper: [2] };
    const { solve }: AutoMovieGeometrySparseQuadratic.IPrepared = prepareSparseQuadratic(data);
    solved(solve(data), [2], -8);
    p[0] = 4;
    solved(solve(data), [1.5], -4.5);
    p[0] = 2;
    a[0] = 2;
    solved(solve(data), [1], -5);
    a[0] = 1;
    linear[0] = -2;
    solved(solve(data), [1], -1);
    linear[0] = -6;
    solved(solve(data), [2], -8);
  });

  test("scales a changed linear term by the kept equilibration and solves as a fresh preparation does", () => {
    const pattern: AutoMovieGeometrySparseQuadratic.IPattern = {
      hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [4, 1, 2] },
      constraints: { rows: 3, columns: 2, start: [0, 2, 4], index: [0, 1, 0, 2], value: [1, 1, 1, 1] },
    };
    const { solve: reused }: AutoMovieGeometrySparseQuadratic.IPrepared = prepareSparseQuadratic(pattern);
    // A penalty raise rewrites only q, as an epigraph cost does, on one
    // linearisation's bounds; each answer is the fresh preparation's.
    for (const linear of [[1, 1], [10, -3], [3, 4], [-0.5, 2], [1, 1]]) {
      const problem: AutoMovieGeometrySparseQuadratic.IProblem = {
        ...pattern,
        linear,
        lower: [-Infinity, -2, -1],
        upper: [1, 0.9, 0.65],
      };
      const got: AutoMovieGeometrySparseQuadratic.IResult = reused(problem);
      const fresh: AutoMovieGeometrySparseQuadratic.IResult = prepareSparseQuadratic(pattern).solve(problem);
      assert.ok(got.success && fresh.success, JSON.stringify([got, fresh]));
      assert.ok(fresh.value.type === "solved");
      solved(got, fresh.value.x, fresh.value.cost);
    }
  });

  test("updates a coupled Hessian and recovers after both refusal statuses", () => {
    const upper: number[] = [1, 0.9, 0.65];
    const data: AutoMovieGeometrySparseQuadratic.IProblem = {
      hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [4, 1, 2] },
      constraints: { rows: 3, columns: 2, start: [0, 2, 4], index: [0, 1, 0, 2], value: [1, 1, 1, 1] },
      linear: [1, 1],
      lower: [1, 0, 0],
      upper,
    };
    const { solve }: AutoMovieGeometrySparseQuadratic.IPrepared = prepareSparseQuadratic(data);
    // Substitute y=1-x: before clipping, the objective is 2*x² - x + 2.
    // y<=0.65 forces x>=0.35.
    solved(solve(data), [0.35, 0.65], 1.895);
    upper[2] = 0.9;
    solved(solve(data), [0.25, 0.75], 1.875);
    upper[2] = 0.65;
    const infeasible: AutoMovieGeometrySparseQuadratic.IResult = solve({ ...data, upper: [1, 0.4, 0.4] });
    assert.ok(!infeasible.success);
    assert.equal(infeasible.value, null);
    assert.equal(infeasible.errors[0]?.quadraticStatus, "infeasible");
    assert.equal(infeasible.errors[0]?.kind, "range");

    // Along (-t,t) the rank-one Hessian vanishes and the objective is -2*t.
    const unbounded: AutoMovieGeometrySparseQuadratic.IResult = solve({
      ...data,
      hessian: { ...data.hessian, value: [1, 1, 1] },
      linear: [1, -1],
      lower: [-Infinity, -Infinity, -Infinity],
      upper: [1, 1, Infinity],
    });
    assert.ok(!unbounded.success);
    assert.equal(unbounded.value, null);
    assert.equal(unbounded.errors[0]?.quadraticStatus, "unbounded");
    assert.equal(unbounded.errors[0]?.kind, "range");
    solved(solve({
      ...data,
      hessian: { ...data.hessian, value: [2, 0, 2] },
      constraints: { ...data.constraints, value: [2, 1, 2, 1] },
      lower: [2, -Infinity, -Infinity],
      upper: [2, Infinity, Infinity],
    }), [0.5, 0.5], 1.5);
    solved(solve(data), [0.35, 0.65], 1.895);
  });

  test("owns the sparsity structure and rejects a different slot order", () => {
    const index: number[] = [0, 1];
    const hessian: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 2, columns: 2, start: [0, 1, 2], index, value: [2, 2] };
    const constraints: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 1, columns: 2, start: [0, 1, 2], index: [0, 0], value: [1, 1] };
    const { solve }: AutoMovieGeometrySparseQuadratic.IPrepared = prepareSparseQuadratic({ hessian, constraints });
    const data: AutoMovieGeometrySparseQuadratic.IProblem = { hessian: { ...hessian, index: [0, 1] }, constraints, linear: [-2, -4], lower: [1], upper: [1] };
    index[1] = 0;
    // On x+y=1 the derivatives agree at x=0, y=1.
    solved(solve(data), [0, 1], -3);
    assert.throws(() => solve({ ...data, hessian }), /differs from its prepared pattern/);
  });

  test("replays bounds bit-identically across refusals and active-set changes", () => {
    const pattern: AutoMovieGeometrySparseQuadratic.IPattern = {
      hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [4, 1, 2] },
      constraints: { rows: 3, columns: 2, start: [0, 2, 4], index: [0, 1, 0, 2], value: [1, 1, 1, 1] },
    };
    const { solve: reused }: AutoMovieGeometrySparseQuadratic.IPrepared = prepareSparseQuadratic(pattern);

    const cases: readonly Pick<AutoMovieGeometrySparseQuadratic.IProblem, "lower" | "upper">[] = [
      { lower: [1, 0, 0], upper: [1, 0.9, 0.65] },
      // A change to bounds alone keeps the row scaling.
      { lower: [1, 0, 0], upper: [1, 0.9, 0.85] },
      // Active-set pattern change (fewer active bounds).
      { lower: [-Infinity, 0, -Infinity], upper: [2, 0.7, Infinity] },
      // A refusal must leave later solves independent.
      { lower: [1, 0.8, 0.8], upper: [1, 0.9, 0.9] },
      // Return to original active pattern + RHS.
      { lower: [1, 0, 0], upper: [1, 0.9, 0.65] },
      // Second RHS-only update after returning.
      { lower: [1, 0, 0], upper: [1, 0.9, 0.85] },
    ];

    for (const bounds of cases) {
      const problem: AutoMovieGeometrySparseQuadratic.IProblem = {
        hessian: { ...pattern.hessian, value: [...pattern.hessian.value] },
        constraints: { ...pattern.constraints, value: [...pattern.constraints.value] },
        linear: [1, 1],
        lower: bounds.lower,
        upper: bounds.upper,
      };
      const got: AutoMovieGeometrySparseQuadratic.IResult = reused(problem);
      const fresh: AutoMovieGeometrySparseQuadratic.IResult = prepareSparseQuadratic(pattern).solve(problem);
      assert.equal(got.success, fresh.success);
      if (got.success && fresh.success) {
        assert.ok(got.value.type === "solved" && fresh.value.type === "solved");
        assert.ok(Object.is(got.value.cost, fresh.value.cost), `cost mismatch: ${got.value.cost} vs ${fresh.value.cost}`);
        assert.equal(got.value.x.length, fresh.value.x.length);
        for (let i: number = 0; i < got.value.x.length; ++i)
          assert.ok(Object.is(got.value.x[i], fresh.value.x[i]), `x[${i}] mismatch`);
      } else if (!got.success && !fresh.success) {
        assert.equal(got.value, null);
        assert.equal(fresh.value, null);
        assert.equal(got.errors[0]?.quadraticStatus, fresh.errors[0]?.quadraticStatus);
      }
    }
  });
});

/** Use the 1e-7 update tolerance from Clarabel.rs b6aa042, tests/data_updating.rs. */
function solved(
  result: AutoMovieGeometrySparseQuadratic.IResult,
  expected: readonly number[],
  cost: number,
): void {
  assert.ok(result.success, JSON.stringify(result));
  const value: AutoMovieGeometrySparseQuadratic.ISolved = result.value;
  assert.ok(value.type === "solved");
  assert.equal(value.x.length, expected.length);
  expected.forEach((entry: number, i: number): void => assert.ok(Math.abs(value.x[i]! - entry) < 1e-7));
  assert.ok(Math.abs(value.cost - cost) < 1e-7);
}

test("changing linear cost in either order preserves the original one-sided optimum", () => {
  const matrix = { rows: 1, columns: 1, start: [0, 1], index: [0], value: [1] };
  for (const order of [[1, 8, 1], [8, 1, 8], [-1, -8, -1]]) {
    const problem = {
      hessian: matrix, constraints: matrix, linear: [order[0]!], upper: [3], lower: [-Infinity],
    };
    const prepared = prepareSparseQuadratic(problem);
    for (const q of order) {
      problem.linear[0] = q;
      const x = Math.min(-q, 3);
      for (const solver of [prepared, prepareSparseQuadratic(problem)]) {
        const result = solver.solve(problem);
        solved(result, [x], 0.5 * x * x + q * x);
        assert.ok(result.success);
        const found = result.value.x[0]!;
        const multiplier = Math.max(0, -q - 3);
        assert.ok(found <= 3 + 1e-7);
        assert.ok(Math.abs(found + q + multiplier) < 1e-7);
        assert.ok(Math.abs(multiplier * (3 - found)) < 1e-7);
      }
    }
  }
});

import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieGeometrySparseQuadratic } from "./AutoMovieGeometrySparseQuadratic";

function csc(
  rows: number,
  columns: number,
  entries: readonly (readonly [number, number, number])[],
): AutoMovieGeometrySparseQuadratic.IMatrix {
  const cols: (readonly [number, number])[][] = Array.from(
    { length: columns },
    (): (readonly [number, number])[] => [],
  );
  for (const [r, c, v] of entries) cols[c]!.push([r, v]);
  const start: number[] = [0];
  const index: number[] = [];
  const value: number[] = [];
  for (const col of cols) {
    col.sort((a, b): number => a[0] - b[0]);
    for (const [r, v] of col) {
      index.push(r);
      value.push(v);
    }
    start.push(index.length);
  }
  return { rows, columns, start, index, value };
}

describe("AutoMovieGeometrySparseQuadratic", (): void => {
  test("rebuilds only the invalidated factor and matches fresh constrained minima", () => {
    const constraints = csc(1, 2, [[0, 0, 1], [0, 1, 1]]);
    const pattern = { hessian: csc(2, 2, [[0, 0, 2], [1, 1, 2]]), constraints };
    const solver = AutoMovieGeometrySparseQuadratic.prepare(pattern);
    // A new conic owns one copy of the active sides. Each initial numeric
    // factor fills the barrier diagonal starting just after the equalities.
    const sides = vi.spyOn(Uint8Array.prototype, "slice");
    const fills = vi.spyOn(Float64Array.prototype, "fill");
    try {
      for (const [h, linear, bound, symbolic, numeric] of [
        [2, -4, 3, 1, 1], [2, -4, 3, 0, 0], [2, -4, 5, 0, 0],
        [2, -2, 5, 0, 0], [4, -2, 5, 0, 1], [4, -2, 5, 0, 0],
        [2, -4, 3, 0, 1], [2, -4, 3, 0, 0],
      ] as const) {
        const problem = {
          hessian: csc(2, 2, [[0, 0, h], [1, 1, 2]]), constraints,
          linear: [linear, -2], lower: [bound], upper: [bound],
        };
        sides.mockClear();
        fills.mockClear();
        const actual = solver.solve(problem);
        const symbolicBuilds = sides.mock.calls.length;
        // Interior initialization always fills its workspace once. Only a new
        // factor also fills a separate diagonal for the initial factorization.
        const diagonalFills = fills.mock.calls.filter(
          ([value, start]) => value === 1 && start === 1,
        ).length;
        assert.equal(symbolicBuilds, symbolic);
        assert.equal(diagonalFills, 1 + numeric);
        assert.deepEqual(actual, AutoMovieGeometrySparseQuadratic.prepare(pattern).solve(problem));
        assert.ok(actual.success);
        // Substitute y = bound - x and solve the resulting scalar quadratic.
        const x = (2 * bound - 2 - linear) / (h + 2);
        assert.ok(Math.abs(actual.value.x[0]! - x) <= 1e-7);
        assert.ok(Math.abs(actual.value.x[1]! - (bound - x)) <= 1e-7);
      }
    } finally {
      fills.mockRestore();
      sides.mockRestore();
    }
  });

  test("solves convex sparse QPs across scales, equality/inequality patterns, RHS reuse and refusals", (): void => {
    const pattern: AutoMovieGeometrySparseQuadratic.IPattern = {
      hessian: csc(2, 2, [
        [0, 0, 1],
        [0, 1, 1],
        [1, 1, 1],
      ]),
      constraints: csc(2, 2, [
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 1],
      ]),
    };
    const solver: AutoMovieGeometrySparseQuadratic.IPrepared = AutoMovieGeometrySparseQuadratic.prepare(pattern);

    for (const scale of [0.1, 1, 10]) {
      // Minimize 0.5 * (2 x^2 + 2 y^2) - 4*scale*x - 2*scale*y s.t. x + y = 3*scale, x >= 0
      // Unconstrained: (2s, s) satisfies x + y = 3s and x >= 0!
      const hessian: AutoMovieGeometrySparseQuadratic.IMatrix = csc(2, 2, [
        [0, 0, 2],
        [0, 1, 0],
        [1, 1, 2],
      ]);
      const constraints: AutoMovieGeometrySparseQuadratic.IMatrix = csc(2, 2, [
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 1],
      ]);
      const first: AutoMovieGeometrySparseQuadratic.IResult = solver.solve({
        hessian,
        linear: [-4 * scale, -2 * scale],
        constraints,
        lower: [3 * scale, 0],
        upper: [3 * scale, Infinity],
      });
      assert.ok(first.success);
      assert.ok(Math.abs(first.value.x[0]! - 2 * scale) <= 1e-6 * scale);
      assert.ok(Math.abs(first.value.x[1]! - 1 * scale) <= 1e-6 * scale);

      // Reuse cached numeric factor with updated linear term & RHS.
      const second: AutoMovieGeometrySparseQuadratic.IResult = solver.solve({
        hessian,
        linear: [-2 * scale, -6 * scale],
        constraints,
        lower: [3 * scale, 2 * scale],
        upper: [3 * scale, Infinity],
      });
      assert.ok(second.success);
      assert.ok(Math.abs(second.value.x[0]! - 2 * scale) <= 1e-6 * scale);
      assert.ok(Math.abs(second.value.x[1]! - 1 * scale) <= 1e-6 * scale);

      // Changing just the active bound must move the optimum.
      const moved = solver.solve({
        hessian, linear: [-2 * scale, -6 * scale], constraints,
        lower: [3 * scale, scale], upper: [3 * scale, Infinity],
      });
      assert.ok(moved.success);
      assert.ok(Math.abs(moved.value.x[0]! - scale) <= 1e-6 * scale);
      assert.ok(Math.abs(moved.value.x[1]! - 2 * scale) <= 1e-6 * scale);
    }

    // Refuses infeasible bounds (lower > upper and NaN).
    const badOrder: AutoMovieGeometrySparseQuadratic.IResult = solver.solve({
      hessian: csc(2, 2, [[0, 0, 1], [0, 1, 0], [1, 1, 1]]),
      linear: [0, 0],
      constraints: csc(2, 2, [[0, 0, 1], [0, 1, 1], [1, 0, 1]]),
      lower: [5, 0],
      upper: [2, Infinity],
    });
    assert.equal(badOrder.success, false);

    const nanBound: AutoMovieGeometrySparseQuadratic.IResult = solver.solve({
      hessian: csc(2, 2, [[0, 0, 1], [0, 1, 0], [1, 1, 1]]),
      linear: [0, 0],
      constraints: csc(2, 2, [[0, 0, 1], [0, 1, 1], [1, 0, 1]]),
      lower: [NaN, 0],
      upper: [2, Infinity],
    });
    assert.equal(nanBound.success, false);

    assert.throws(
      () =>
        AutoMovieGeometrySparseQuadratic.prepare({
          hessian: csc(2, 3, [[0, 0, 1]]),
          constraints: csc(1, 2, [[0, 0, 1]]),
        }),
      /Incompatible/,
    );
  });
});

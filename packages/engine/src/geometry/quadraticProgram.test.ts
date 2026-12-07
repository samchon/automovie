import { throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import { AutoMovieEngineMath } from "../index";

type Input = Parameters<typeof AutoMovieEngineMath.solveQuadraticProgram>[0];

type Result = ReturnType<typeof AutoMovieEngineMath.solveQuadraticProgram>;

describe("AutoMovieEngineMath.createQuadraticMemory", (): void => {
  /**
   * A quadratic solve receives fresh, aligned workspace views.
   *
   * Scenarios:
   *
   * 1. Eight bytes give address zero and two views of a zeroed buffer.
   * 2. Nine bytes round to sixteen. A larger workspace has an addressable
   *    last integer slot, and invalid byte counts cannot allocate it.
   * 3. Separate solves have independent buffers even when previous views remain.
   */
  test("a quadratic solve receives fresh, aligned workspace views", (): void => {
    const first = AutoMovieEngineMath.createQuadraticMemory(8);
    const other = AutoMovieEngineMath.createQuadraticMemory(8);
    assert.equal(first.address, 0, "first site");
    assert.equal(first.heap.floats[0], 0, "zeroed");
    assert.ok(first.heap.floats.buffer === first.heap.integers.buffer, "float and integer views share storage");
    first.heap.floats[0] = 1.25;
    assert.equal(first.heap.floats[0], 1.25, "written value");
    assert.equal(other.heap.floats[0], 0, "second solve starts clear");

    const aligned = AutoMovieEngineMath.createQuadraticMemory(9).heap;
    assert.equal(aligned.floats.byteLength, 16, "aligned length");
    const bytes = new Uint8Array(aligned.floats.buffer);
    bytes[8] = 123;
    assert.equal(bytes[8], 123, "last requested byte");
    for (const size of [0, -1, 0x100000000])
      assert.ok(throwsError(() => AutoMovieEngineMath.createQuadraticMemory(size), "integer byte count"), `reject byte count ${size}`);

    const larger = AutoMovieEngineMath.createQuadraticMemory(65553).heap;
    assert.equal(larger.floats.byteLength, 65560, "large aligned length");
    larger.integers[16384] = 12345;
    assert.equal(larger.integers[16384], 12345, "far integer slot");
    first.heap.floats[0] = 999;
    other.heap.floats[0] = 2.5;
    const next = AutoMovieEngineMath.createQuadraticMemory(8).heap;
    assert.ok(next.floats[0] === 0 && other.heap.floats[0] === 2.5, "fresh again");
  });
});

describe("AutoMovieEngineMath.solveQuadraticKernel", (): void => {
  /**
   * `solveQuadraticProgram` minimizes sum d_i x_i^2 / 2 + q.x over linear rows
   * lower <= a.x <= upper, returning status 1 solved, 2 primal infeasible (with a
   * Farkas witness) or 3 dual infeasible (with a descent ray).
   *
   * Expectations: two-variable optima from Lagrange multipliers, one-variable
   * ones from completing the square, residuals under 1e-7.
   *
   * Scenarios:
   *
   * 1. X0 + x1 >= 1 with equal curvatures splits 0.5, 0.5; with curvatures 1 and 4
   *    0.8, 0.2, a cap x0 <= 0.6 turns it to 0.6, 0.4.
   * 2. Curvatures 2, 8 with q = (-6, 16) and no rows: (3, -2). Zero curvature, q =
   *    -1, x in [0, 2] beside an empty row and a zero-weight row: 2. x = 2 fixed:
   *    2. q = 2 under x <= 10: -2. Mixed rows x0 >= 1, x0 + x1 = 3, x1 <= 2 with
   *    curvatures 1, 4: (2.4, 0.6).
   * 3. Repeating a solve gives the same result; overwriting a result, or a supplied
   *    initial vector, changes neither the input nor a later solve. Prepared
   *    equalities solve different endpoints against a fixed coefficient snapshot.
   * 4. A 2048-variable chain x_i = x_{i+1} in [-10, 10] with curvature 1 and q = -2
   *    solves to 2 everywhere, objective -2 x 2048, dual gap under 1e-5.
   * 5. The bounds x >= 2 and x <= 1 are infeasible (2) with signed multipliers y0 <
   *    0 < y1 that sum to zero and satisfy 2 y0 + y1 < 0; zero curvature with q =
   *    -1 is unbounded (3) with a ray x > 0.
   * 6. Near-parallel contact: x, y in [0, 1] with x + e y >= 1 + e forces x = y = 1
   *    (objective 2.5, dual gap under 1e-7) for e = 1 down to 1e-8, rows in
   *    either order; e = 0 frees y to 0; a gap of 0.1 beyond is infeasible.
   * 7. Refused: no or oversized dimensions, unequal vectors, an empty initial,
   *    negative curvature, +-1e30 linear terms, empty weights, indices -1, 1 and
   *    repeated, reversed and infinite bounds; admitted: zero curvature with
   *    bounds +-1e29 and an equality at 0 with an initial value. A
   *    zero-dimensional kernel call reports a negative setup status and the next
   *    public solve still succeeds.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names solved, infeasible and unbounded certificates, residual tolerances, near-parallel binding rows and input failures.
   * @evidence contracts/development/testing.md#behavioral-verification Calls public and kernel solvers on explicit bounded and unbounded systems and checks minimizers, residuals, Farkas witness, descent ray and repeatability.
   * @evidence contracts/development/testing.md#independent-expectations Completing squares and Lagrange multipliers give exact small solutions. Opposed x bounds are contradictory, and minimizing −x without a cap has a positive descent ray.
   */
  test("`solveQuadraticProgram` minimizes sum d_i x_i^2 / 2 + q.x over linear rows lower <= a.x <= upper, returning status 1 solved, 2 primal infeasible (with a Farkas witness) or 3 dual infeasible (with a descent ray)", (): void => {
    const solve = AutoMovieEngineMath.solveQuadraticProgram;
    function row(
      indices: number[],
      weights: number[],
      lower: number | null,
      upper: number | null,
    ): IAutoMovieQuadraticRow {
      return {
        indices,
        weights,
        lower,
        upper,
      };
    }
    function solved(
      label: string,
      result: Result,
      expected: number[],
      e: number = 1e-6,
    ): void {
      assert.equal(result.status, 1, `${label} status`);
      assert.ok(result.primal.length === expected.length &&
          result.primal.every(
            (v: number, i: number): boolean => Math.abs(v - expected[i]!) < e,
          ), `${label} optimum ${JSON.stringify(result.primal)}`);
      assert.ok(result.maximumViolation < 1e-7, `${label} feasible`);
      assert.ok(result.stationarityResidual < 1e-7, `${label} stationary`);
    }
    const sum: IAutoMovieQuadraticRow = row([0, 1], [1, 1], 1, null);

    // 1.
    solved(
      "equal split",
      solve({ diagonal: [1, 1], linear: [0, 0], rows: [sum] }),
      [0.5, 0.5],
    );
    const input: Input = {
      diagonal: [1, 4],
      linear: [0, 0],
      rows: [sum],
      initial: [1, 1],
    };
    const before: string = JSON.stringify(input);
    const first: Result = solve(input);
    solved("fourfold", first, [0.8, 0.2]);
    solved(
      "capped",
      solve({ ...input, rows: [sum, row([0], [1], 0, 0.6)] }),
      [0.6, 0.4],
    );

    // 2.
    solved(
      "centre",
      solve({ diagonal: [2, 8], linear: [-6, 16], rows: [] }),
      [3, -2],
    );
    solved(
      "linear",
      solve({
        diagonal: [0],
        linear: [-1],
        rows: [
          row([0], [1], 0, 2),
          row([], [], null, null),
          row([0], [0], -1, 1),
        ],
      }),
      [2],
    );
    solved(
      "fixed",
      solve({ diagonal: [1], linear: [0], rows: [row([0], [1], 2, 2)] }),
      [2],
    );
    solved(
      "square",
      solve({ diagonal: [1], linear: [2], rows: [row([0], [1], null, 10)] }),
      [-2],
    );
    solved(
      "mixed rows",
      solve({
        diagonal: [1, 4],
        linear: [0, 0],
        rows: [
          row([0], [1], 1, null),
          row([0, 1], [1, 1], 3, 3),
          row([1], [1], null, 2),
        ],
      }),
      [2.4, 0.6],
    );

    // 3.
    assert.deepEqual(solve(input), first, "repeat");
    first.primal[0] = 999;
    first.dual[0] = 999;
    solved("after overwrite", solve(input), [0.8, 0.2]);
    assert.deepEqual(JSON.stringify(input), before, "input kept");

    const fixedDiagonal: number[] = [1, 4];
    const fixedWeights: number[] = [3, 3];
    const prepare = AutoMovieEngineMath.prepareEqualityQuadraticProgram;
    const solveEquality = prepare({
      diagonal: fixedDiagonal,
      linear: [-2, 1],
      rows: [row([0, 1], fixedWeights, 0, 0)],
    });
    fixedDiagonal[0] = 16;
    fixedWeights[1] = 2;
    for (const endpoint of [2, -1, 0, 2]) {
      const bound: number = 3 * endpoint;
      const result: Result = solveEquality([bound]);
      const original: Result = solve({
        diagonal: [1, 4],
        linear: [-2, 1],
        rows: [row([0, 1], [3, 3], bound, bound)],
      });
      solved(`prepared equality ${endpoint}`, result, [
        0.6 + 0.8 * endpoint,
        -0.6 + 0.2 * endpoint,
      ]);
      assert.deepEqual(result.iterations, original.iterations, "prepared equality iterations");
      assert.ok(Math.abs(result.dual[0]! - (1.4 - 0.8 * endpoint) / 3) < 1e-7 &&
          Math.abs(result.objective - original.objective) < 1e-9, "prepared equality dual and objective");
      result.primal[0] = 999;
      result.dual[0] = 999;
    }
    assert.ok(throwsError(() => prepare(input), "finite equality rows"), "prepared equality refuses intervals");
    assert.ok(throwsError(() => solveEquality([]), "dimensions"), "prepared equality refuses the wrong endpoint count");

    // 4.
    const size: number = 2048;
    const chain: Result = solve({
      diagonal: new Array<number>(size).fill(1),
      linear: new Array<number>(size).fill(-2),
      rows: [
        ...Array.from({ length: size - 1 }, (_: unknown, i: number) =>
          row([i, i + 1], [1, -1], 0, 0),
        ),
        ...Array.from({ length: size }, (_: unknown, i: number) =>
          row([i], [1], -10, 10),
        ),
      ],
    });
    solved("chain", chain, new Array<number>(size).fill(2), 1e-7);
    assert.ok(Math.abs(chain.objective + 2 * size) < 1e-7 &&
        Math.abs(chain.objective - chain.dualObjective) < 1e-5, "chain objective");

    // 5.
    const infeasible: Result = solve({
      diagonal: [1],
      linear: [0],
      rows: [row([0], [1], 2, null), row([0], [1], null, 1)],
    });
    assert.ok(infeasible.status === 2 &&
        -0.1 > infeasible.dual[0]! &&
        infeasible.dual[1]! > 0.1 &&
        Math.abs(infeasible.dual[0]! + infeasible.dual[1]!) < 1e-7 &&
        -0.1 > 2 * infeasible.dual[0]! + infeasible.dual[1]!, "Farkas witness");
    const unbounded: Result = solve({ diagonal: [0], linear: [-1], rows: [] });
    assert.ok(unbounded.status === 3 && unbounded.primal[0]! > 0.1, "descent ray");

    // 6.
    function contact(e: number, gap: number, first: boolean): Result {
      const box: IAutoMovieQuadraticRow[] = [
        row([0], [1], 0, 1),
        row([1], [1], 0, 1),
      ];
      const touch: IAutoMovieQuadraticRow = row(
        [0, 1],
        [1, e],
        1 + e + gap,
        null,
      );
      return solve({
        diagonal: [1, 4],
        linear: [0, 0],
        rows: first ? [touch, ...box] : [...box, touch],
      });
    }
    for (const e of [1, 1e-2, 1e-4, 1e-6, 1e-8])
      for (const order of [false, true]) {
        const r: Result = contact(e, 0, order);
        assert.ok(r.status === 1 &&
            r.primal.every((v: number): boolean => Math.abs(v - 1) < 1e-7) &&
            r.maximumViolation < 1e-8 &&
            Math.abs(r.objective - 2.5) < 1e-7 &&
            Math.abs(r.objective - r.dualObjective) < 1e-7, `corner ${e}/${order}`);
      }
    const free: Result = contact(0, 0, false);
    assert.ok(free.status === 1 &&
        Math.abs(free.primal[0]! - 1) < 1e-7 &&
        Math.abs(free.primal[1]!) < 1e-4, "zero coefficient");
    assert.equal(contact(1, 0.1, false).status, 2, "gap infeasible");

    // 7.
    const valid: Input = { diagonal: [1], linear: [0], rows: [] };
    function refused(patch: Partial<Input>, message: string): void {
      assert.ok(throwsError((): unknown => solve({ ...valid, ...patch }), message), `refused ${message}`);
      assert.equal(solve(valid).status, 1, "valid survives");
    }
    refused({ diagonal: [], linear: [] }, "dimensions");
    refused({ diagonal: new Array(0x80000000) }, "dimensions");
    refused({ rows: new Array(0x80000000) }, "dimensions");
    refused({ linear: [] }, "dimensions");
    refused({ initial: [] }, "dimensions");
    refused({ diagonal: [-1] }, "nonnegative");
    for (const value of [1e30, -1e30])
      refused({ linear: [value] }, "smaller than 1e30");
    const equality: IAutoMovieQuadraticRow = row([0], [1], 0, 0);
    refused({ rows: [{ ...equality, weights: [] }] }, "dimensions");
    for (const indices of [[-1], [1], [0, 0]])
      refused(
        {
          rows: [{ ...equality, indices, weights: indices.map((): number => 1) }],
        },
        "indices",
      );
    refused({ rows: [{ ...equality, lower: 1 }] }, "ordered");
    refused({ rows: [{ ...equality, lower: -Infinity }] }, "smaller than 1e30");
    refused({ rows: [{ ...equality, upper: Infinity }] }, "smaller than 1e30");
    assert.equal(solve({ diagonal: [0], linear: [0], rows: [row([0], [1], -1e29, 1e29)] })
        .status, 1, "bounds below the sentinel");
    assert.equal(solve({ ...valid, rows: [equality], initial: [0] }).status, 1, "equality with initial");
    const setup = AutoMovieEngineMath.solveQuadraticKernel({
      diagonal: [],
      linear: [],
      columns: [0],
      rowIndices: [],
      values: [],
      lower: [],
      upper: [],
    });
    assert.ok(setup.status < 0, "kernel setup refused");
    assert.equal(solve(valid).status, 1, "recovered");
  });
});

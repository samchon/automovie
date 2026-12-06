import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { type IQuadraticData } from "./equilibrateQuadraticCoefficients";
import { prepareKktFactor } from "./prepareKktFactor";

describe("quadratic factor", () => {
  test("refuses signed overflow without losing the prepared factor", () => {
    const empty = new Float64Array();
    const data: IQuadraticData = {
      n: 1,
      m: 0,
      equalities: 0,
      columns: Int32Array.of(0, 0),
      rows: new Int32Array(),
      values: empty,
      p: Float64Array.of(0.5),
      q: Float64Array.of(0),
      b: empty,
      originalRows: new Int32Array(),
      signs: empty,
      d: Float64Array.of(1),
      e: empty,
      c: 1,
      normq: 0,
      normb: 0,
    };
    const solve = prepareKktFactor(data)(data).update(empty);
    assert.ok(solve);
    // Each right side is finite, but division by the half-unit pivot overflows.
    for (const right of [Number.MAX_VALUE, -Number.MAX_VALUE])
      assert.equal(solve(Float64Array.of(right)), undefined);
    nearVector(solve(Float64Array.of(1)), [2]);
  });

  test("binds separately allocated coefficient slots and keeps diagonal solves independent", () => {
    const { pattern, data } = factorFixture();
    const bind = prepareKktFactor(pattern);
    const factor = bind(data);
    const low = factor.update(Float64Array.of(2, 1));
    const high = factor.update(Float64Array.of(0, 3));
    assert.ok(low && high);

    // With x=(2,-1,3), z=(1,-2), both KKT matrices give the same top rows.
    // Their distinct lower rows are A*x - diag(h)*z.
    const lowRight = Float64Array.of(6, -2, 22, 11, 5);
    const highRight = Float64Array.of(6, -2, 22, 13, 9);
    const expected = [2, -1, 3, 1, -2];
    const first = low(lowRight);
    const second = high(highRight);
    nearVector(first, expected);
    nearVector(second, expected);
    first![0] = 40;
    nearVector(low(lowRight), expected);
    nearVector(second, expected);
    assert.equal(high(highRight.subarray(1)), undefined);
  });

  test("owns the prepared slot order and refuses structural changes before a solve", () => {
    const { pattern, data } = factorFixture();
    const bind = prepareKktFactor(pattern);
    const changed: Partial<IQuadraticData>[] = [
      { n: 2 },
      { m: 3 },
      { columns: Int32Array.of(0, 1, 3, 4) },
      { rows: Int32Array.of(0, 1, 1, 0) },
      { values: Float64Array.of(1, 2, 3) },
      { p: Float64Array.of(6, 7) },
      { edges: [...data.edges!].reverse() },
    ];
    for (const edit of changed) assert.throws(() => bind({ ...data, ...edit }), RangeError);

    pattern.rows.reverse();
    assert.throws(() => bind(pattern), RangeError);
    const solve = bind(data).update(Float64Array.of(2, 1));
    nearVector(solve?.(Float64Array.of(6, -2, 22, 11, 5)), [2, -1, 3, 1, -2]);
  });

  test("keeps earlier residuals when an independent state is measured", () => {
    const interval = makeInterval();
    const state = {
      x: Float64Array.of(1),
      s: Float64Array.of(2),
      z: Float64Array.of(3),
      tau: 4,
      kappa: 5,
    };
    const before = AutoMovieEngineMath.measureQuadraticState(interval, state);
    const after = AutoMovieEngineMath.measureQuadraticState(interval, {
      ...state,
      x: Float64Array.of(2),
    });
    // The dual residual is 32 - 3 - 4*x and the row residual is x + 2 - 2.
    assert.deepEqual([...before.rx, ...before.rz], [25, 1]);
    assert.deepEqual([...after.rx, ...after.rz], [21, 2]);
  });

  test("preserves the outer Newton directions when the same factor solves a nested bound", () => {
    const interval = makeInterval();
    const retained = AutoMovieEngineMath.createQuadraticFactor(interval);
    const outerWorkspace = new Float64Array(3);
    let nested: ReturnType<typeof AutoMovieEngineMath.solveQuadraticInterior> | undefined;
    let updates: number = 0;
    const trigger: IAutoMovieCreateQuadraticFactor.IResult = {
      nonzeros: retained.nonzeros,
      update(h) {
        const solve = retained.update(h);
        if (++updates !== 2 || solve === null) return solve;
        let directions: number = 0;
        return (right): Float64Array | undefined => {
          if (++directions === 2)
            nested = AutoMovieEngineMath.solveQuadraticInterior(
              { ...interval, b: Float64Array.of(3), normb: 3 },
              new Float64Array(3),
              1,
              retained,
            );
          return solve(right);
        };
      },
    };
    const outer = AutoMovieEngineMath.solveQuadraticInterior(interval, outerWorkspace, 1, trigger);
    assert.ok(nested);
    assert.equal(outer.status, 1);
    assert.equal(nested.status, 1);
    // 2*x² - 8*x attains its unrestricted minimum at 2. At x=1/2, the
    // active upper bound has multiplier 8 - 4*(1/2) = 6.
    nearVector(outer.primal, [0.5], 1e-8);
    nearVector(outer.dual, [6], 1e-8);
    nearVector(nested.primal, [2], 1e-8);
    nearVector(nested.dual, [0], 1e-8);
  });
});

function factorFixture(): { pattern: IQuadraticData; data: IQuadraticData } {
  const pattern: IQuadraticData = {
    n: 3,
    m: 2,
    equalities: 0,
    columns: Int32Array.of(0, 2, 3, 4),
    rows: Int32Array.of(1, 0, 1, 0),
    values: new Float64Array(4),
    edges: [{ row: 1, column: 2, value: 0 }, { row: 0, column: 2, value: 1 }],
    p: Float64Array.of(6, 7, 8),
    q: new Float64Array(3),
    b: new Float64Array(2),
    originalRows: Int32Array.of(0, 1),
    signs: Float64Array.of(1, 1),
    d: Float64Array.of(1, 1, 1),
    e: Float64Array.of(1, 1),
    c: 1,
    normq: 0,
    normb: 0,
  };
  return {
    pattern,
    data: {
      ...pattern,
      columns: pattern.columns.slice(),
      rows: pattern.rows.slice(),
      values: Float64Array.of(1, 2, -1, 3),
      edges: [{ row: 1, column: 2, value: 1 }, { row: 0, column: 2, value: -2 }],
    },
  };
}

function makeInterval(): ReturnType<typeof AutoMovieEngineMath.createQuadraticConicProgram> {
  return AutoMovieEngineMath.createQuadraticConicProgram(
    AutoMovieEngineMath.assembleQuadraticProgram({
      diagonal: [4],
      linear: [-8],
      rows: [{ indices: [0], weights: [1], lower: null, upper: 0.5 }],
    }),
  );
}

function nearVector(actual: ArrayLike<number> | undefined, expected: readonly number[], tolerance: number = 1e-10): void {
  assert.ok(actual);
  assert.equal(actual.length, expected.length);
  expected.forEach((value, i) => assert.ok(Math.abs(actual[i]! - value) < tolerance));
}

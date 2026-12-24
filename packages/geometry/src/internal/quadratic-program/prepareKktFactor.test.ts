import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { IQuadraticData } from "./IQuadraticData";
import { orderKktPattern } from "./orderKktPattern";
import { prepareKktFactor } from "./prepareKktFactor";

/** Entries below the diagonal of a symmetric matrix's factor, eliminated in an order. */
function eliminationFill(order: ArrayLike<number>, edges: readonly { row: number; column: number }[]): number {
  const size: number = order.length;
  const place: number[] = new Array<number>(size);
  for (let at: number = 0; at < size; ++at) place[order[at]!] = at;
  const below: Set<number>[] = Array.from({ length: size }, () => new Set());
  for (const { row, column } of edges)
    below[Math.min(place[row]!, place[column]!)]!.add(Math.max(place[row]!, place[column]!));
  let fill: number = 0;
  for (const rows of below) {
    fill += rows.size;
    // What a column leaves behind goes to its parent, the first row below it.
    let parent: number = Infinity;
    for (const row of rows) parent = Math.min(parent, row);
    for (const row of rows) if (row !== parent) below[parent]!.add(row);
  }
  return fill;
}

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
    const before = AutoMovieGeometryMath.measureQuadraticState(interval, state);
    const after = AutoMovieGeometryMath.measureQuadraticState(interval, {
      ...state,
      x: Float64Array.of(2),
    });
    // The dual residual is 32 - 3 - 4*x and the row residual is x + 2 - 2.
    assert.deepEqual([...before.rx, ...before.rz], [25, 1]);
    assert.deepEqual([...after.rx, ...after.rz], [21, 2]);
  });

  test("preserves the outer Newton directions when the same factor solves a nested bound", () => {
    const interval = makeInterval();
    const retained = AutoMovieGeometryMath.createQuadraticFactor(interval);
    const outerWorkspace = new Float64Array(3);
    let nested: ReturnType<typeof AutoMovieGeometryMath.solveQuadraticInterior> | undefined;
    let updates: number = 0;
    const trigger: IAutoMovieCreateQuadraticFactor.IResult = {
      nonzeros: retained.nonzeros,
      update(h) {
        const solve = retained.update(h);
        if (++updates !== 2 || solve === null) return solve;
        let directions: number = 0;
        return (right): Float64Array | undefined => {
          if (++directions === 2)
            nested = AutoMovieGeometryMath.solveQuadraticInterior(
              { ...interval, b: Float64Array.of(3), normb: 3 },
              new Float64Array(3),
              1,
              retained,
            );
          return solve(right);
        };
      },
    };
    const outer = AutoMovieGeometryMath.solveQuadraticInterior(interval, outerWorkspace, 1, trigger);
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

  test("reuses pooled iteration storage bit-identically and handles extreme exponents", () => {
    const { pattern, data } = factorFixture();
    const factor = prepareKktFactor(pattern)(data);
    const first = factor.prepareIteration();
    assert.equal(first.refactor(Float64Array.of(2, 1)), true);
    nearVector(first.solve(Float64Array.of(6, -2, 22, 11, 5)), [2, -1, 3, 1, -2]);
    assert.equal(first.refactor(Float64Array.of(0, 3)), true);
    nearVector(first.solveConstant(Float64Array.of(6, -2, 22, 13, 9)), [2, -1, 3, 1, -2]);
    first.release();

    // Sequential acquire reuses the released slot and reproduces identical bits.
    const second = factor.prepareIteration();
    assert.equal(second.refactor(Float64Array.of(2, 1)), true);
    const pooledSolution = second.solve(Float64Array.of(6, -2, 22, 11, 5));
    const snapshotSolve = factor.update(Float64Array.of(2, 1));
    assert.ok(pooledSolution && snapshotSolve);
    const snapshotSolution = snapshotSolve(Float64Array.of(6, -2, 22, 11, 5));
    assert.deepEqual(Array.from(pooledSolution), Array.from(snapshotSolution!));
    second.release();

    // Extreme exponents above 2^500 exercise the slow-path compensated arithmetic.
    const big: number = 2 ** 520;
    const scaled: IQuadraticData = {
      ...data,
      p: Float64Array.of(6 * big, 7 * big, 8 * big),
      values: Float64Array.of(big, 2 * big, -big, 3 * big),
      edges: [{ row: 1, column: 2, value: big }, { row: 0, column: 2, value: -2 * big }],
    };
    const bigSolve = prepareKktFactor(pattern)(scaled).update(
      Float64Array.of(2 * big, big),
    );
    assert.ok(bigSolve);
    nearVector(
      bigSolve(Float64Array.of(6 * big, -2 * big, 22 * big, 11 * big, 5 * big)),
      [2, -1, 3, 1, -2],
      1e-9,
    );
  });

  test("sorts wide columns stably past the insertion-sort cutoff", () => {
    const n: number = 40;
    const columns: Int32Array = new Int32Array(n + 1);
    const rows: Int32Array = new Int32Array(n);
    const values: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; i++) {
      columns[i + 1] = i + 1;
      rows[i] = 0;
      values[i] = i % 2 === 0 ? 1 : -1;
    }
    const p: Float64Array = new Float64Array(n).fill(2);
    const wide: IQuadraticData = {
      n,
      m: 1,
      equalities: 0,
      columns,
      rows,
      values,
      p,
      q: new Float64Array(n),
      b: new Float64Array(1),
      originalRows: Int32Array.of(0),
      signs: Float64Array.of(1),
      d: new Float64Array(n).fill(1),
      e: Float64Array.of(1),
      c: 1,
      normq: 0,
      normb: 0,
    };
    const solve = prepareKktFactor(wide)(wide).update(Float64Array.of(1));
    assert.ok(solve);
    // Exact solution: x_i = 1, z = 0 gives P*x + A'*z = 2 and A*x - z = 0.
    const rhs: Float64Array = new Float64Array(n + 1);
    rhs.fill(2, 0, n);
    const expected: number[] = new Array<number>(n).fill(1);
    expected.push(0);
    nearVector(solve(rhs), expected, 1e-10);
  });

  test("isolates concurrent prepareIteration handles and preserves Object.is bit-exactness across pool reuse and signed-zero RHS", () => {
    const { pattern, data } = factorFixture();
    const factor = prepareKktFactor(pattern)(data);

    const hA = Float64Array.of(2, 1);
    const hB = Float64Array.of(0.5, 4);
    const rhsA = Float64Array.of(6, -2, 22, 11, 5);
    const rhsB = Float64Array.of(-0, 3, -7, 1.5, -2.5);

    // Reference fresh snapshot solves.
    const refA = factor.update(hA)!(rhsA)!.slice();
    const refB = factor.update(hB)!(rhsB)!.slice();

    // Concurrent acquire: iterA holds the pool slot, iterB allocates an independent slot.
    const iterA = factor.prepareIteration();
    const iterB = factor.prepareIteration();
    try {
      assert.equal(iterA.refactor(hA), true);
      assert.equal(iterB.refactor(hB), true);

      // Interleave solves, wrong-length refusal and NaN input on iterB without affecting iterA.
      const outA1 = iterA.solve(rhsA)!.slice();
      const outB1 = iterB.solve(rhsB)!.slice();
      assert.equal(iterB.solve(rhsB.subarray(1)), undefined);
      iterB.solve(Float64Array.of(Number.NaN, 0, 0, 0, 0));
      const outA2 = iterA.solveConstant(rhsA)!.slice();

      for (let i: number = 0; i < refA.length; ++i) {
        assert.ok(Object.is(outA1[i], refA[i]), `iterA.solve[${i}]`);
        assert.ok(Object.is(outA2[i], refA[i]), `iterA.solveConstant[${i}]`);
        assert.ok(Object.is(outB1[i], refB[i]), `iterB.solve[${i}]`);
      }
    } finally {
      iterA.release();
      iterB.release();
    }

    // Re-acquire released pool slot and confirm zero state leakage.
    const iterC = factor.prepareIteration();
    try {
      assert.equal(iterC.refactor(hB), true);
      const outC = iterC.solve(rhsB)!;
      for (let i: number = 0; i < refB.length; ++i)
        assert.ok(Object.is(outC[i], refB[i]), `reused iterC[${i}]`);
    } finally {
      iterC.release();
    }
  });

  test("factors and solves 75 right-hand sides on a 30x30 2-ring biharmonic SPD grid", () => {
    const rows: number = 30;
    const cols: number = 30;
    const n: number = rows * cols;
    // Build a symmetric 2-ring biharmonic-like SPD matrix Q = L + L^2 + 1e-4*I
    // matching the Human bodyTransfer.inpaint sparsity pattern and multi-RHS load.
    const diag: Float64Array = new Float64Array(n);
    const edges: { row: number; column: number; value: number }[] = [];
    for (let r: number = 0; r < rows; ++r) {
      for (let c: number = 0; c < cols; ++c) {
        const u: number = r * cols + c;
        let sumAbs: number = 0;
        for (let dr: number = -2; dr <= 2; ++dr) {
          for (let dc: number = -2; dc <= 2; ++dc) {
            if (dr === 0 && dc === 0) continue;
            const manhattan: number = Math.abs(dr) + Math.abs(dc);
            if (manhattan > 2 && (Math.abs(dr) > 1 || Math.abs(dc) > 1)) continue;
            const nr: number = r + dr;
            const nc: number = c + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            const v: number = nr * cols + nc;
            const coeff: number = manhattan === 1 ? -8 : manhattan === 2 && dr !== 0 && dc !== 0 ? 2 : 1;
            sumAbs += Math.abs(coeff);
            if (u < v) edges.push({ row: u, column: v, value: coeff });
          }
        }
        diag[u] = sumAbs + 1e-4;
      }
    }
    const empty: Float64Array = new Float64Array(0);
    const data: IQuadraticData = {
      n,
      m: 0,
      equalities: 0,
      columns: new Int32Array(n + 1),
      rows: new Int32Array(0),
      values: empty,
      p: diag,
      edges,
      q: new Float64Array(n),
      b: empty,
      originalRows: new Int32Array(0),
      signs: empty,
      d: new Float64Array(n).fill(1),
      e: empty,
      c: 1,
      normq: 0,
      normb: 0,
    };
    const solve = prepareKktFactor(data)(data).update(empty);
    assert.ok(solve);
    const rhs: Float64Array = new Float64Array(n);
    let firstOut: Float64Array | undefined;
    for (let s: number = 0; s < 75; ++s) {
      for (let i: number = 0; i < n; ++i)
        rhs[i] = Math.sin((i + 1) * 0.17 + s * 0.31);
      const x: Float64Array | undefined = solve(rhs);
      assert.ok(x !== undefined);
      if (s === 0) firstOut = x.slice();
    }
    // Check exact residual on the first RHS against Q * x = rhs.
    for (let i: number = 0; i < n; ++i) rhs[i] = Math.sin((i + 1) * 0.17);
    const residual: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i)
      residual[i] = diag[i]! * firstOut![i]! - rhs[i]!;
    for (const edge of edges) {
      residual[edge.row]! += edge.value * firstOut![edge.column]!;
      residual[edge.column]! += edge.value * firstOut![edge.row]!;
    }
    let maxRes: number = 0;
    for (let i: number = 0; i < n; ++i)
      maxRes = Math.max(maxRes, Math.abs(residual[i]!));
    assert.ok(maxRes < 1e-10, `max residual ${maxRes}`);
  });

  test("solves 60x60 meter-scale biharmonic SPD 75-RHS bit-identically across unpacked and packed supernode panels", () => {
    const rows: number = 60;
    const cols: number = 60;
    const n: number = rows * cols;
    // Q = K + K M^-1 K on a 60x60 grid with h = 0.005 m (M = 2.5e-5, diag ~ 8e5).
    const h: number = 0.005;
    const invM: number = 1 / (h * h);
    const diag: Float64Array = new Float64Array(n);
    const edges: { row: number; column: number; value: number }[] = [];
    for (let r: number = 0; r < rows; ++r) {
      for (let c: number = 0; c < cols; ++c) {
        const u: number = r * cols + c;
        diag[u] = 4 + 20 * invM;
        const offsets: [number, number, number][] = [
          [0, 1, -1 - 8 * invM],
          [1, 0, -1 - 8 * invM],
          [1, 1, 2 * invM],
          [1, -1, 2 * invM],
          [0, 2, 1 * invM],
          [2, 0, 1 * invM],
        ];
        for (const [dr, dc, val] of offsets) {
          const nr: number = r + dr;
          const nc: number = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const v: number = nr * cols + nc;
          edges.push({ row: u < v ? u : v, column: u < v ? v : u, value: val });
        }
      }
    }
    const empty: Float64Array = new Float64Array(0);
    const data: IQuadraticData = {
      n,
      m: 0,
      equalities: 0,
      columns: new Int32Array(n + 1),
      rows: new Int32Array(0),
      values: empty,
      p: diag,
      edges,
      q: new Float64Array(n),
      b: empty,
      originalRows: new Int32Array(0),
      signs: empty,
      d: new Float64Array(n).fill(1),
      e: empty,
      c: 1,
      normq: 0,
      normb: 0,
    };
    const factor = prepareKktFactor(data)(data);
    const solve = factor.update(empty);
    assert.ok(solve !== null);
    // Minimum degree filled between 200,000 and 210,000 entries of this 60 x 60 grid when the limit was set.
    assert.ok(factor.nonzeros < 210_000, `unexpected fill ${factor.nonzeros}`);
    // The factor holds what its own order fills, which is less than the row by row order fills.
    assert.equal(factor.nonzeros, eliminationFill(orderKktPattern(data), edges));
    assert.ok(factor.nonzeros < eliminationFill(Array.from({ length: n }, (_, at: number): number => at), edges));

    const firstRhs: Float64Array = new Float64Array(n);
    for (let c: number = 0; c < cols; ++c) {
      firstRhs[c] = (c === 0 ? 1 : 0.1) * invM;
      firstRhs[(rows - 1) * cols + c] = 0.05 * invM;
    }
    // Call #1 runs unpacked supernodal substitute.
    const unpackedOut: Float64Array | undefined = solve(firstRhs);
    assert.ok(unpackedOut !== undefined);
    const unpackedCopy: Float64Array = unpackedOut.slice();

    // Calls #2..#75 trigger lazy 4-wide packed panels on call #3.
    const rhs: Float64Array = new Float64Array(n);
    for (let s: number = 1; s < 75; ++s) {
      rhs.fill(0);
      for (let c: number = 0; c < cols; ++c) {
        rhs[c] = (c === s % cols ? 1 : 0.1) * invM;
        rhs[(rows - 1) * cols + c] = 0.05 * invM;
      }
      const x: Float64Array | undefined = solve(rhs);
      assert.ok(x !== undefined);
    }

    // Re-solve `firstRhs` on the packed panel path and confirm Object.is bit-exactness.
    const packedOut: Float64Array | undefined = solve(firstRhs);
    assert.ok(packedOut !== undefined);
    for (let i: number = 0; i < n; ++i) {
      assert.ok(
        Object.is(packedOut[i], unpackedCopy[i]),
        `unpacked vs packed mismatch at ${i}`,
      );
    }

    // Verify true residual ||Q x - b||_inf / ||b||_inf < 1e-12.
    const residual: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i) {
      residual[i] = diag[i]! * packedOut[i]! - firstRhs[i]!;
    }
    for (const edge of edges) {
      residual[edge.row] = residual[edge.row]! + edge.value * packedOut[edge.column]!;
      residual[edge.column] = residual[edge.column]! + edge.value * packedOut[edge.row]!;
    }
    let maxRes: number = 0;
    for (let i: number = 0; i < n; ++i)
      maxRes = Math.max(maxRes, Math.abs(residual[i]!));
    assert.ok(maxRes < 1e-12 * invM, `max residual ${maxRes}`);
  });

  test("factors and solves 20 disconnected 2-ring tubular cylinders (16000 vertices) accurately", () => {
    const components: number = 20;
    const rings: number = 20;
    const around: number = 40;
    const perComp: number = rings * around;
    const n: number = components * perComp;
    const diag: Float64Array = new Float64Array(n);
    const edges: { row: number; column: number; value: number }[] = [];
    for (let comp: number = 0; comp < components; ++comp) {
      const base: number = comp * perComp;
      for (let r: number = 0; r < rings; ++r) {
        for (let c: number = 0; c < around; ++c) {
          const u: number = base + r * around + c;
          let sumAbs: number = 0;
          for (let dr: number = -2; dr <= 2; ++dr) {
            for (let dc: number = -2; dc <= 2; ++dc) {
              if (dr === 0 && dc === 0) continue;
              const manhattan: number = Math.abs(dr) + Math.abs(dc);
              if (manhattan > 2 && (Math.abs(dr) > 1 || Math.abs(dc) > 1))
                continue;
              const nr: number = r + dr;
              if (nr < 0 || nr >= rings) continue;
              const nc: number = (c + dc + around) % around;
              const v: number = base + nr * around + nc;
              const coeff: number =
                manhattan === 1 ? -8 : manhattan === 2 && dr !== 0 && dc !== 0 ? 2 : 1;
              sumAbs += Math.abs(coeff);
              if (u < v) edges.push({ row: u, column: v, value: coeff });
            }
          }
          diag[u] = sumAbs + 1;
        }
      }
    }
    const empty: Float64Array = new Float64Array(0);
    const data: IQuadraticData = {
      n,
      m: 0,
      equalities: 0,
      columns: new Int32Array(n + 1),
      rows: new Int32Array(0),
      values: empty,
      p: diag,
      edges,
      q: new Float64Array(n),
      b: empty,
      originalRows: new Int32Array(0),
      signs: empty,
      d: new Float64Array(n).fill(1),
      e: empty,
      c: 1,
      normq: 0,
      normb: 0,
    };
    const factor = prepareKktFactor(data)(data);
    const solve = factor.update(empty);
    assert.ok(solve !== null);
    const rhs: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i) rhs[i] = Math.sin((i + 1) * 0.13);
    const x: Float64Array | undefined = solve(rhs);
    assert.ok(x !== undefined);
    const residual: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i) residual[i] = diag[i]! * x[i]! - rhs[i]!;
    for (const edge of edges) {
      residual[edge.row] = residual[edge.row]! + edge.value * x[edge.column]!;
      residual[edge.column] = residual[edge.column]! + edge.value * x[edge.row]!;
    }
    let maxRes: number = 0;
    for (let i: number = 0; i < n; ++i)
      maxRes = Math.max(maxRes, Math.abs(residual[i]!));
    assert.ok(maxRes < 1e-11, `max residual ${maxRes}`);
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

function makeInterval(): ReturnType<typeof AutoMovieGeometryMath.createQuadraticConicProgram> {
  return AutoMovieGeometryMath.createQuadraticConicProgram(
    AutoMovieGeometryMath.assembleQuadraticProgram({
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

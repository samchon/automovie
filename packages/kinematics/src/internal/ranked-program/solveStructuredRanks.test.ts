import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IStructuredRank } from "./IStructuredRank";
import { checkRanks } from "./checkRanks";
import { enterRow } from "./enterRow";
import { leastDistance } from "./leastDistance";
import { loadStructuredRanks } from "./loadStructuredRanks";
import { materializeRow } from "./materializeRow";
import { partitionRankComponents } from "./partitionRankComponents";
import { settleRows } from "./settleRows";
import { solveRanks } from "./solveRanks";
import { solveStructuredRanks } from "./solveStructuredRanks";

test("charges the unsettled row interval and skips settled implicit entries", () => {
  let operations = 0;
  let bytes = 0;
  const state = loadStructuredRanks({
    size: 5,
    weights: new Float64Array(5).fill(1),
    rounds: 10,
    ranks: [
      { kind: "room", lower: new Float64Array(5).fill(-1), upper: new Float64Array(5).fill(1), lines: [] },
      { kind: "rows", rows: [Float64Array.of(0, 1, 0, -1, 0)], lower: Float64Array.of(-1), upper: Float64Array.of(1), weights: null },
    ],
    work: {
      debit(resource, count = 1) {
        if (resource === "operations") operations += count;
        if (resource === "traversed") bytes += count;
      },
      reserve: () => () => {},
    },
  }, true);
  state.settled = 2;
  operations = bytes = 0;
  assert.equal(leastDistance(state, 6), "met");
  // One iteration, three vector squares, three implicit entries and columns 2 through 3 of the dense row.
  assert.equal(operations, 1 + 3 + 3 + 2);
  assert.equal(bytes, 3 * 8 + (3 + 2) * 16);
});

test("what the softness may leave of a row counts in the unit of that row", (): void => {
  for (const length of [1e-3, 1, 1e6, 1e12])
    for (const weights of [null, Float64Array.of(4, 9)]) {
      const rows: readonly Float64Array[] = [Float64Array.of(length, length), Float64Array.of(length, -length)];
      const goals: Float64Array = Float64Array.of(3 * length, length);
      const { missed, step } = solveStructuredRanks({
        size: 2,
        weights: Float64Array.of(1, 4),
        rounds: 100,
        // Coarse for the unknowns, but no row may miss its goal by more than a hundredth.
        tolerance: 1e-4,
        miss: 0.01,
        ranks: [
          { kind: "room", lower: new Float64Array(2).fill(-5), upper: new Float64Array(2).fill(5), lines: [] },
          { kind: "rows", rows, lower: goals, upper: goals, weights },
        ],
      });
      // x + y = 3 and x - y = 1.
      assert.ok(Math.abs(step[0]! - 2) <= 1e-4 && Math.abs(step[1]! - 1) <= 1e-4, `${length}: ${step.join()}`);
      for (const miss of missed[1]!) assert.ok(Math.abs(miss) <= 0.01, `${length}: ${missed[1]!.join()}`);
    }
});

test("isolates angular preferences from a mixed component in either order", (): void => {
  for (const size of [2, 4, 12]) {
    for (const reverse of [false, true]) {
      const first: number = reverse ? size - 2 : 0;
      const rows: Float64Array[] = [];
      const goals: number[] = [];
      for (const col of size === 2 ? [0] : [0, size - 2]) {
        for (const sign of reverse ? [-1, 1] : [1, -1]) {
          const row: Float64Array = new Float64Array(size);
          row[col] = 1;
          row[col + 1] = sign;
          rows.push(row);
          goals.push(1 + sign);
        }
      }
      const result = solveStructuredRanks({
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 100,
        ranks: [
          {
            kind: "room",
            lower: new Float64Array(size).fill(-5),
            upper: new Float64Array(size).fill(5),
            lines: [],
          },
          {
            kind: "rows",
            rows,
            lower: Float64Array.from(goals),
            upper: Float64Array.from(goals),
            weights: null,
            damp: (columns, count): boolean =>
              count > 1 && columns.every((column: number): boolean => column === first || column === first + 1),
          },
        ],
      });
      // Both pairs ask for x + y = 2 and x - y = 0. Only the angular pair
      // also pays twice its squared length, the mean squared residual.
      assert.equal(result.stopped, "settled");
      for (const col of size === 2 ? [0] : [0, size - 2])
        for (const i of [col, col + 1])
          assert.ok(Math.abs(result.step[i]! - (col === first ? 0.5 : 1)) <= 1e-6);
    }
  }
});

test("damps disconnected preferences independently at every component size", (): void => {
  for (const size of [4, 8, 12]) {
    const rank = (a: number, b: number, damp: boolean): IStructuredRank => {
      const first: Float64Array = new Float64Array(size);
      const second: Float64Array = new Float64Array(size);
      first[0] = 1;
      second[2] = 1;
      if (damp) {
        first[1] = 1;
        second[3] = 1;
      }
      return {
        kind: "rows",
        rows: [first, second],
        lower: Float64Array.of(a, b),
        upper: Float64Array.of(a, b),
        weights: null,
        damp: (): boolean => damp,
      };
    };
    const result = solveStructuredRanks({
      size,
      weights: new Float64Array(size).fill(1),
      rounds: 100,
      ranks: [
        {
          kind: "room",
          lower: new Float64Array(size).fill(-5),
          upper: new Float64Array(size).fill(5),
          lines: [],
        },
        rank(1, 1, false),
        rank(2, 4, true),
      ],
    });
    // The two free directions minimize (1 - x)² + x² and (3 - y)² + 9y².
    assert.equal(result.stopped, "settled");
    assert.ok(Math.abs(result.step[1]! - 0.5) <= 1e-6);
    assert.ok(Math.abs(result.step[3]! - 0.3) <= 1e-6);
  }
});

test("damps each projected preference while leaving its null space to later ranks", (): void => {
  for (const size of [3, 12]) {
    for (const cost of [1, 16]) {
      const row = (x: number, y: number, z: number): Float64Array => {
        const values: Float64Array = new Float64Array(size);
        values.set([x, y, z]);
        return values;
      };
      const rank = (change: Float64Array, goal: number, damp: boolean = false): IStructuredRank => ({
        kind: "rows",
        rows: [change],
        lower: Float64Array.of(goal),
        upper: Float64Array.of(goal),
        weights: null,
        damp: (): boolean => damp,
      });
      const lower: Float64Array = new Float64Array(size).fill(-3);
      const upper: Float64Array = new Float64Array(size).fill(3);
      // At an active lower stop of 3/4 the stronger solution leaves 1/4
      // to correct. Minimizing (1/4 - d)² + d²/16 gives d = 4/17.
      for (const [lo, hi, expected] of [
        [-3, 3, 0.5],
        [0.75, 3, 0.75 + 4 / 17],
        [-3, 0.25, 0.25],
      ] as const) {
        lower[1] = lo;
        upper[1] = hi;
        const result = solveStructuredRanks({
          size,
          weights: new Float64Array(size).fill(cost),
          rounds: 100,
          ranks: [
            { kind: "room", lower, upper, lines: [] },
            rank(row(1, 0, 0), 1),
            rank(row(1, 1, 0), 2, true),
            rank(row(0, 1, 1), 2),
          ],
        });
        const [x, y, z] = result.step;
        assert.equal(result.stopped, "settled");
        assert.ok(Math.abs(x! - 1) <= 1e-6);
        assert.ok(Math.abs(y! - expected) <= 1e-6);
        assert.ok(Math.abs(y! + z! - 2) <= 1e-6);
        assert.ok(Math.abs(result.missed[2]![0]! - (x! + y! - 2)) <= 1e-6);
        assert.ok(Math.abs(result.pressures[1]![0]! - (expected - 1)) <= 1e-6);
      }
    }
  }
});

describe("Rank #5 block-diagonal splitting, implicit diagonal rows, and Round 2 P1 #9 guards", (): void => {
  test("block-diagonal 32 and 64 unknowns split into exact component widths while coupled control stays full width", (): void => {
    for (const totalSize of [32, 64]) {
      const blockWidth: number = 2;
      const blocks: number = totalSize / blockWidth;
      const weights: Float64Array = new Float64Array(totalSize).fill(1);
      const invSqrt: Float64Array = new Float64Array(totalSize).fill(1);
      const roomLower: Float64Array = new Float64Array(totalSize).fill(-0.5);
      const roomUpper: Float64Array = new Float64Array(totalSize).fill(0.5);

      const rank1Rows: Float64Array[] = [];
      const rank1Lower: Float64Array = new Float64Array(blocks);
      const rank1Upper: Float64Array = new Float64Array(blocks);
      for (let b: number = 0; b < blocks; ++b) {
        const row: Float64Array = new Float64Array(totalSize);
        row[b * 2] = 1;
        row[b * 2 + 1] = 1;
        rank1Rows.push(row);
        // Half of the blocks hit the box bound to exercise activations, settling, and pressures.
        const target: number = b % 2 === 0 ? 0.8 : 0.4;
        rank1Lower[b] = target;
        rank1Upper[b] = target;
      }

      const rank2Rows: Float64Array[] = [];
      const rank2Lower: Float64Array = new Float64Array(blocks);
      const rank2Upper: Float64Array = new Float64Array(blocks);
      for (let b: number = 0; b < blocks; ++b) {
        const row: Float64Array = new Float64Array(totalSize);
        row[b * 2] = 1;
        row[b * 2 + 1] = -1;
        rank2Rows.push(row);
        rank2Lower[b] = 1.5;
        rank2Upper[b] = 1.5;
      }

      const structuredRanks: readonly IStructuredRank[] = [
        { kind: "room", lower: roomLower, upper: roomUpper, lines: [] },
        {
          kind: "rows",
          rows: rank1Rows,
          lower: rank1Lower,
          upper: rank1Upper,
          weights: null,
        },
        {
          kind: "rows",
          rows: rank2Rows,
          lower: rank2Lower,
          upper: rank2Upper,
          weights: null,
        },
      ];
      const ends: Int32Array = Int32Array.of(
        0,
        totalSize,
        totalSize + blocks,
        totalSize + 2 * blocks,
      );
      const part = partitionRankComponents(
        totalSize,
        structuredRanks,
        invSqrt,
        ends,
      );
      assert.equal(part.single, false);
      assert.equal(part.components.length, blocks);
      assert.equal(
        Math.max(...part.components.map((c) => c.length)),
        blockWidth,
        `expected max component width ${blockWidth} for ${totalSize} decoupled unknowns`,
      );

      const blockAns = solveStructuredRanks({
        size: totalSize,
        weights,
        rounds: Math.max(200, 10 * (totalSize + 2 * blocks)),
        ranks: structuredRanks,
      });
      assert.equal(blockAns.stopped, "settled");
      // Verify exact analytic per-block optimum (box [-0.5, 0.5], x0+x1=target, then x0-x1=1.5 -> x0=0.5, x1=target-0.5).
      for (let b: number = 0; b < blocks; ++b) {
        const target: number = b % 2 === 0 ? 0.8 : 0.4;
        assert.ok(Math.abs(blockAns.step[b * 2]! - 0.5) <= 1e-6);
        assert.ok(Math.abs(blockAns.step[b * 2 + 1]! - (target - 0.5)) <= 1e-6);
      }

      // Verify coupled control (chain coupling all unknowns) stays a single component of width `totalSize`.
      const coupledRows: Float64Array[] = [];
      for (let i: number = 0; i < totalSize - 1; ++i) {
        const r: Float64Array = new Float64Array(totalSize);
        r[i] = 1;
        r[i + 1] = -1;
        coupledRows.push(r);
      }
      const coupledRanks: readonly IStructuredRank[] = [
        { kind: "room", lower: roomLower, upper: roomUpper, lines: [] },
        {
          kind: "rows",
          rows: coupledRows,
          lower: new Float64Array(totalSize - 1),
          upper: new Float64Array(totalSize - 1),
          weights: null,
        },
      ];
      const coupledPart = partitionRankComponents(
        totalSize,
        coupledRanks,
        invSqrt,
        Int32Array.of(0, totalSize, 2 * totalSize - 1),
      );
      assert.equal(coupledPart.single, true);
      assert.equal(coupledPart.components.length, 1);
      assert.equal(coupledPart.components[0]!.length, totalSize);

      const coupled = solveStructuredRanks({
        size: totalSize,
        weights,
        rounds: Math.max(200, 10 * (2 * totalSize)),
        ranks: coupledRanks,
      });
      assert.equal(coupled.stopped, "settled");
    }
  });

  test("implicit diagonal room rows stay unmaterialized until touched and only materialize on activation", (): void => {
    const size: number = 64;
    const state = loadStructuredRanks(
      {
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 200,
        ranks: [
          {
            kind: "room",
            lower: new Float64Array(size).fill(-1),
            upper: new Float64Array(size).fill(1),
            lines: [],
          },
        ],
      },
      true,
    );
    assert.equal(
      state.rows.filter((r) => r !== null).length,
      0,
      "untouched diagonal room rows must remain implicit (null)",
    );
    // Activating 2 rows materializes only those 2 rows out of 64.
    state.side[3] = 1;
    enterRow(state, 3, 0);
    state.side[17] = -1;
    enterRow(state, 17, 0);
    assert.equal(
      state.rows.filter((r) => r !== null).length,
      2,
      "only activated diagonal rows should materialize dense arrays",
    );

    // Trivial box-only unknowns holding 0 solve to exact zero with 0 active-set rounds.
    const trivial = solveStructuredRanks({
      size,
      weights: new Float64Array(size).fill(1),
      rounds: 200,
      ranks: [
        {
          kind: "room",
          lower: new Float64Array(size).fill(-1),
          upper: new Float64Array(size).fill(1),
          lines: [],
        },
      ],
    });
    assert.equal(trivial.stopped, "settled");
    assert.equal(trivial.rounds, 0);
    assert.ok(trivial.step.every((v) => v === 0));
  });

  test("Round 2 P1 #9: extreme scales 1e200 and 1e-200 solve identically to unit scale with exact A^T p = x", (): void => {
    for (const scale of [1e200, 1e-200]) {
      const answer = solveRanks({
        size: 1,
        start: null,
        rounds: 50,
        weights: Float64Array.of(1),
        ranks: [
          {
            matrix: Float64Array.of(scale),
            lower: Float64Array.of(scale),
            upper: Float64Array.of(scale),
            weights: null,
          },
        ],
      });
      assert.equal(answer.stopped, "settled", `scale ${scale}`);
      assert.ok(
        Math.abs(answer.step[0]! - 1) <= 1e-9,
        `scale ${scale}: expected x=1, got ${answer.step[0]}`,
      );
      assert.ok(
        Math.abs(answer.missed[0]![0]!) <= 1e-9 * scale,
        `scale ${scale}: expected missed=0, got ${answer.missed[0]![0]}`,
      );
      assert.deepEqual([...answer.active[0]!], [0], `scale ${scale}`);
      const atp: number = scale * answer.pressures[0]![0]!;
      assert.ok(
        Math.abs(atp - answer.step[0]!) <= 1e-9,
        `scale ${scale}: expected A^T p = x = 1, got ${atp}`,
      );
    }
  });

  test("Round 2 P1 #9: checkRanks refuses wrong weights, matrix, bounds, and row weights by field while preserving legal open bounds", (): void => {
    const validOpen = checkRanks({
      size: 2,
      start: null,
      rounds: 50,
      weights: Float64Array.of(1, 2),
      ranks: [
        {
          matrix: Float64Array.of(1, 0, 0, 1),
          lower: Float64Array.of(-Infinity, 0),
          upper: Float64Array.of(5, Infinity),
          weights: Float64Array.of(1, 0),
        },
      ],
    });
    assert.equal(validOpen, null, "legal open bounds (-Infinity, Infinity) must be preserved");

    // An unknown weighs more than 0, and a row 0 or more.
    for (const weight of [0, -1]) {
      const refused = checkRanks({ size: 1, start: null, rounds: 50, weights: Float64Array.of(weight), ranks: [] });
      assert.ok(refused !== null);
      assert.deepEqual(refused.errors[0]!.segments, ["weights", 0]);
    }

    const row = {
      matrix: Float64Array.of(1),
      lower: Float64Array.of(0),
      upper: Float64Array.of(1),
      weights: null,
    };
    const fieldOf = (wrong: Partial<Parameters<typeof checkRanks>[0]["ranks"][number]>): readonly (string | number)[] => {
      const refused = checkRanks({ size: 1, start: null, rounds: 50, weights: Float64Array.of(1), ranks: [{ ...row, ...wrong }] });
      assert.ok(refused !== null);
      return refused.errors[0]!.segments;
    };
    assert.deepEqual(fieldOf({ matrix: Float64Array.of(1, 2) }), ["ranks", 0, "matrix"]);
    assert.deepEqual(fieldOf({ lower: Float64Array.of(2) }), ["ranks", 0, "lower", 0]);
    assert.deepEqual(fieldOf({ upper: Float64Array.of(1, 2) }), ["ranks", 0, "upper"]);
    assert.deepEqual(fieldOf({ weights: Float64Array.of(-1) }), ["ranks", 0, "weights", 0]);
  });

  test("Round 2 P1 #9: second-rank budget exhaustion rolls back cleanly with exact residuals and zero stale pressures", (): void => {
    // Rank 0 activates x0 >= 0.5 (1 change). Rank 1 has conflicting equalities + one slack inequality -> exhausts rounds=2.
    const ans = solveRanks({
      size: 2,
      start: null,
      rounds: 2,
      weights: Float64Array.of(1, 1),
      ranks: [
        {
          matrix: Float64Array.of(1, 0, 0, 1),
          lower: Float64Array.of(0.5, -1),
          upper: Float64Array.of(1, 1),
          weights: null,
        },
        {
          matrix: Float64Array.of(1, 1, 1, -1, 0, 1, 0, 1),
          lower: Float64Array.of(5, 5, 5, -10),
          upper: Float64Array.of(5, 5, 5, 10),
          weights: null,
        },
      ],
    });
    assert.equal(ans.stopped, "rounds");
    // Must roll back to Rank 0's exact prefix solution (x0 = 0.5, x1 = 0).
    assert.ok(Math.abs(ans.step[0]! - 0.5) <= 1e-9);
    assert.ok(Math.abs(ans.step[1]!) <= 1e-9);
    // Original residuals of Rank 1 at (0.5, 0) are [-4.5, -4.5, -5, 0].
    assert.ok(Math.abs(ans.missed[1]![0]! + 4.5) <= 1e-9);
    assert.ok(Math.abs(ans.missed[1]![1]! + 4.5) <= 1e-9);
    assert.ok(Math.abs(ans.missed[1]![2]! + 5.0) <= 1e-9);
    assert.equal(ans.missed[1]![3], 0);
    // Strictly-inactive row 3 of Rank 1 is not active, and ALL aborted Rank 1 pressures are 0 (no stale pressure).
    assert.equal(ans.active[1]!.includes(3), false);
    assert.ok(ans.pressures[1]!.every((p) => p === 0));
    // Rank 0 active row 0 has exact shortest-vector pressure (0.5), and inactive row 1 is not active.
    assert.deepEqual([...ans.active[0]!], [0]);
    assert.ok(Math.abs(ans.pressures[0]![0]! - 0.5) <= 1e-9);
  });

  test("Rank #7: single-column reflection against 100 disjoint diagonal rows performs 0 disjoint visits and matches dense reference", (): void => {
    const disjointCount: number = 100;
    const size: number = 1 + disjointCount;
    const lower: Float64Array = new Float64Array(size).fill(-1);
    const upper: Float64Array = new Float64Array(size).fill(1);
    // Column 0 is an active held equality x0 = 2; columns 1..100 are 100 disjoint implicit diagonal rows.
    lower[0] = 2;
    upper[0] = 2;
    const state = loadStructuredRanks(
      {
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 200,
        ranks: [{ kind: "room", lower, upper, lines: [] }],
      },
      true,
    );
    // Activate and hold row 0 so settleRows executes one single-column Householder reflection on column 0.
    state.side[0] = 1;
    state.held[0] = 1;
    enterRow(state, 0, 2);
    state.vector[0] = 2;

    let disjointVisits: number = 0;
    for (let col: number = 1; col < size; ++col) {
      const originalBucket: number[] = state.diagByCol[col]!;
      state.diagByCol[col] = new Proxy(originalBucket, {
        get(target, prop, receiver) {
          ++disjointVisits;
          return Reflect.get(target, prop, receiver);
        },
      });
    }
    const origRows = state.rows;
    const proxiedState = {
      ...state,
      rows: new Proxy(origRows, {
        get(target, prop, receiver) {
          if (typeof prop === "string") {
            const idx: number = Number(prop);
            if (idx >= 1 && idx < size) ++disjointVisits;
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    };

    settleRows(proxiedState);
    assert.equal(proxiedState.settled, 1);
    assert.equal(
      disjointVisits,
      0,
      `single-column reflection must visit 0 disjoint diagonal rows, saw ${disjointVisits}`,
    );
    for (let row: number = 1; row < size; ++row)
      assert.equal(origRows[row], null, `disjoint diagonal row ${row} must remain unmaterialized`);

    // Compare directly against a dense reference state where all 101 rows are materialized before settleRows.
    const denseState = loadStructuredRanks(
      {
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 200,
        ranks: [{ kind: "room", lower, upper, lines: [] }],
      },
      true,
    );
    for (let r: number = 0; r < size; ++r) materializeRow(denseState, r);
    denseState.side[0] = 1;
    denseState.held[0] = 1;
    enterRow(denseState, 0, 2);
    denseState.vector[0] = 2;
    settleRows(denseState);
    assert.equal(proxiedState.settled, denseState.settled);
    assert.deepEqual([...proxiedState.vector], [...denseState.vector]);
    assert.deepEqual([...proxiedState.least], [...denseState.least]);
    assert.deepEqual([...proxiedState.most], [...denseState.most]);
    assert.deepEqual([...proxiedState.status], [...denseState.status]);
    assert.deepEqual([...proxiedState.active], [...denseState.active]);
    assert.deepEqual([...proxiedState.multipliers], [...denseState.multipliers]);

    // Compare full multi-rank solve (implicit indexed diagonal rows) against a fully-materialized dense reference.
    const r1Row0: Float64Array = new Float64Array(size);
    r1Row0[0] = 1;
    r1Row0[1] = 1;
    const r1Row1: Float64Array = new Float64Array(size);
    r1Row1[2] = 1;
    r1Row1[3] = -1;
    const r1Row2: Float64Array = new Float64Array(size);
    r1Row2[0] = 0.5;
    r1Row2[50] = 1;
    const denseMatrix0: Float64Array = new Float64Array(size * size);
    for (let col: number = 0; col < size; ++col) denseMatrix0[col * size + col] = 1;
    const denseMatrix1: Float64Array = new Float64Array(3 * size);
    denseMatrix1.set(r1Row0, 0);
    denseMatrix1.set(r1Row1, size);
    denseMatrix1.set(r1Row2, 2 * size);
    const r1Lower: Float64Array = Float64Array.of(2.5, 0.8, 1.4);
    const r1Upper: Float64Array = Float64Array.of(2.5, 0.8, 1.4);
    const weights: Float64Array = new Float64Array(size).fill(1);

    const indexed: Parameters<typeof solveStructuredRanks>[0] = {
      size,
      weights,
      rounds: 400,
      ranks: [
        { kind: "room", lower, upper, lines: [] },
        {
          kind: "rows",
          rows: [r1Row0, r1Row1, r1Row2],
          lower: r1Lower,
          upper: r1Upper,
          weights: null,
        },
      ],
    };
    const indexedAns = solveStructuredRanks(indexed);
    // Rows that nobody asks for their pressures leave everything else as it is.
    assert.deepEqual(solveStructuredRanks({ ...indexed, pressures: false }), { ...indexedAns, pressures: [] });
    const denseAns = solveRanks({
      size,
      start: null,
      weights,
      rounds: 400,
      ranks: [
        { matrix: denseMatrix0, lower, upper, weights: null },
        { matrix: denseMatrix1, lower: r1Lower, upper: r1Upper, weights: null },
      ],
    });

    assert.equal(indexedAns.stopped, denseAns.stopped);
    assert.deepEqual([...indexedAns.step], [...denseAns.step]);
    assert.deepEqual(
      indexedAns.active.map((a) => [...a]),
      denseAns.active.map((a) => [...a]),
    );
    assert.deepEqual(
      indexedAns.pressures.map((p) => [...p]),
      denseAns.pressures.map((p) => [...p]),
    );
    assert.deepEqual(
      indexedAns.missed.map((m) => [...m]),
      denseAns.missed.map((m) => [...m]),
    );

    // Also verify materializeRow updates diagByCol and denseRows in ascending order.
    const checkState = loadStructuredRanks(
      {
        size: 6,
        weights: new Float64Array(6).fill(1),
        rounds: 50,
        ranks: [
          {
            kind: "room",
            lower: new Float64Array(6).fill(-1),
            upper: new Float64Array(6).fill(1),
            lines: [],
          },
        ],
      },
      true,
    );
    materializeRow(checkState, 4);
    materializeRow(checkState, 1);
    materializeRow(checkState, 3);
    assert.deepEqual(checkState.denseRows, [1, 3, 4]);
    assert.deepEqual(checkState.diagByCol[4], []);
    assert.deepEqual(checkState.diagByCol[1], []);
    assert.deepEqual(checkState.diagByCol[3], []);
    assert.deepEqual(checkState.diagByCol[2], [2]);
  });

  test("sparse settleRows preserves implicit diagonals and block sparsity on 100-DOF coupled two-body systems", (): void => {
    const size: number = 100;
    const lower: Float64Array = new Float64Array(size).fill(-1);
    const upper: Float64Array = new Float64Array(size).fill(1);
    // Body A (cols 0..49) + Body B (cols 50..99) coupled by one handshake row [48, 49, 98, 99].
    const bodyARow: Float64Array = new Float64Array(size);
    bodyARow[5] = 1;
    bodyARow[6] = -1;
    const bodyBRow: Float64Array = new Float64Array(size);
    bodyBRow[88] = 1;
    bodyBRow[89] = 0.5;
    bodyBRow[90] = -0.5;
    const handshakeRow: Float64Array = new Float64Array(size);
    handshakeRow[48] = 1;
    handshakeRow[49] = 1;
    handshakeRow[98] = -1;
    handshakeRow[99] = -1;

    // 1) Settling a single-column row at col 90 (at=0) performs exact 2-column signed swap with 0 diagonal materializations.
    const swapState = loadStructuredRanks(
      {
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 400,
        ranks: [
          { kind: "room", lower, upper, lines: [] },
          {
            kind: "rows",
            rows: [bodyARow, bodyBRow, handshakeRow],
            lower: Float64Array.of(0.2, 0.3, 0),
            upper: Float64Array.of(0.2, 0.3, 0),
            weights: null,
          },
        ],
      },
      true,
    );
    swapState.side[90] = 1;
    swapState.held[90] = 1;
    enterRow(swapState, 90, 1);
    swapState.vector[90] = 1;
    settleRows(swapState);
    assert.equal(swapState.settled, 1);
    // Diagonal row 0 (swapped to col 90) and all other 98 diagonal rows stay unmaterialized (null)!
    for (let r: number = 0; r < size; ++r) {
      if (r === 90) continue;
      assert.equal(swapState.rows[r], null, `diagonal row ${r} must remain implicit after 1-col swap`);
    }
    assert.equal(swapState.diagCol[0], 90);
    // Body A row [5..6] was completely untouched and kept its exact narrow span [5..6].
    assert.equal(swapState.rowFirst[size], 5);
    assert.equal(swapState.rowLast[size], 6);

    // 2) Settling a multi-column Body B row [88, 89, 90] at `at=0` pre-swaps 0<->88 without materializing Body A's col 0.
    const multiState = loadStructuredRanks(
      {
        size,
        weights: new Float64Array(size).fill(1),
        rounds: 400,
        ranks: [
          { kind: "room", lower, upper, lines: [] },
          {
            kind: "rows",
            rows: [bodyARow, bodyBRow, handshakeRow],
            lower: Float64Array.of(0.2, 0.3, 0),
            upper: Float64Array.of(0.2, 0.3, 0),
            weights: null,
          },
        ],
      },
      true,
    );
    const bodyBRowIdx: number = size + 1;
    multiState.side[bodyBRowIdx] = 1;
    multiState.held[bodyBRowIdx] = 1;
    enterRow(multiState, bodyBRowIdx, 1);
    settleRows(multiState);
    assert.equal(multiState.settled, 1);
    // Body A diagonal row 0 (pre-swapped to col 88) and all Body A diagonal rows 1..49 stay implicit!
    for (let r: number = 0; r < 50; ++r)
      assert.equal(multiState.rows[r], null, `Body A diagonal row ${r} must stay implicit`);
    assert.equal(multiState.diagCol[0], 88);
    // Body A dense row [5..6] stays untouched at [5..6].
    assert.equal(multiState.rowFirst[size], 5);
    assert.equal(multiState.rowLast[size], 6);
    // Only Body B diagonal rows 88, 89, 90 materialized (3 out of 100!).
    let materializedDiag: number = 0;
    for (let r: number = 0; r < size; ++r)
      if (multiState.rows[r] !== null) ++materializedDiag;
    assert.equal(materializedDiag, 3);

    // 3) Full multi-rank solve matches exact analytic optimum and zero KKT miss across all ranks.
    const r2Row: Float64Array = new Float64Array(size);
    r2Row[0] = 1;
    r2Row[5] = 1;
    r2Row[88] = 1;
    r2Row[90] = 1;
    const lowerHit: Float64Array = new Float64Array(size).fill(-1);
    const upperHit: Float64Array = new Float64Array(size).fill(1);
    lowerHit[90] = 0.5;
    upperHit[90] = 0.5;
    const ans = solveStructuredRanks({
      size,
      weights: new Float64Array(size).fill(1),
      rounds: 600,
      ranks: [
        { kind: "room", lower: lowerHit, upper: upperHit, lines: [] },
        {
          kind: "rows",
          rows: [bodyARow, bodyBRow, handshakeRow],
          lower: Float64Array.of(0.4, 0.3, 0.2),
          upper: Float64Array.of(0.4, 0.3, 0.2),
          weights: null,
        },
        {
          kind: "rows",
          rows: [r2Row],
          lower: Float64Array.of(1.5),
          upper: Float64Array.of(1.5),
          weights: null,
        },
      ],
    });
    assert.equal(ans.stopped, "settled");
    assert.ok(Math.abs(ans.step[90]! - 0.5) <= 1e-9);
    assert.ok(Math.abs(ans.step[5]! - ans.step[6]! - 0.4) <= 1e-9);
    assert.ok(Math.abs(ans.step[88]! + 0.5 * ans.step[89]! - 0.5 * ans.step[90]! - 0.3) <= 1e-9);
    assert.ok(Math.abs(ans.step[48]! + ans.step[49]! - ans.step[98]! - ans.step[99]! - 0.2) <= 1e-9);
    assert.ok(Math.abs(ans.step[0]! + ans.step[5]! + ans.step[88]! + ans.step[90]! - 1.5) <= 1e-9);
  });
});

import { AutoMovieGeometryDenseLinearAlgebraOperations as DenseLinalg } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { checkRanks } from "./checkRanks";
import { loadStructuredRanks } from "./loadStructuredRanks";
import { solveRanks } from "./solveRanks";
import { solveStructuredRanks } from "./solveStructuredRanks";

describe("Rank #5 block-diagonal splitting, implicit diagonal rows, and Round 2 P1 #9 guards", (): void => {
  test("block-diagonal 32 and 64 unknowns bound LDL component width while coupled control uses full width", (): void => {
    for (const totalSize of [32, 64]) {
      const blockWidth: number = 2;
      const blocks: number = totalSize / blockWidth;
      const weights: Float64Array = new Float64Array(totalSize).fill(1);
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

      let maxLdlDim: number = 0;
      const origPrepare = DenseLinalg.prepareIncrementalLdl.bind(DenseLinalg);
      const spy = vi
        .spyOn(DenseLinalg, "prepareIncrementalLdl")
        .mockImplementation((opts) => {
          if (opts.maxDimension > maxLdlDim) maxLdlDim = opts.maxDimension;
          return origPrepare(opts);
        });

      let blockAns: AutoMovieKinematicsRankedProgram.IStep;
      try {
        blockAns = solveStructuredRanks({
          size: totalSize,
          weights,
          rounds: Math.max(200, 10 * (totalSize + 2 * blocks)),
          ranks: [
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
          ],
        });
      } finally {
        spy.mockRestore();
      }

      assert.equal(blockAns.stopped, "settled");
      assert.equal(
        maxLdlDim,
        blockWidth,
        `expected max LDL component width ${blockWidth} for ${totalSize} decoupled unknowns, got ${maxLdlDim}`,
      );

      // Verify exact analytic per-block optimum (box [-0.5, 0.5], x0+x1=target, then x0-x1=1.5 -> x0=0.5, x1=target-0.5).
      for (let b: number = 0; b < blocks; ++b) {
        const target: number = b % 2 === 0 ? 0.8 : 0.4;
        assert.ok(Math.abs(blockAns.step[b * 2]! - 0.5) <= 1e-6);
        assert.ok(Math.abs(blockAns.step[b * 2 + 1]! - (target - 0.5)) <= 1e-6);
      }

      // Verify coupled control (chain coupling all unknowns) uses full dimension!
      const coupledRows: Float64Array[] = [];
      for (let i: number = 0; i < totalSize - 1; ++i) {
        const r: Float64Array = new Float64Array(totalSize);
        r[i] = 1;
        r[i + 1] = -1;
        coupledRows.push(r);
      }
      let coupledMaxDim: number = 0;
      const spyCoupled = vi
        .spyOn(DenseLinalg, "prepareIncrementalLdl")
        .mockImplementation((opts) => {
          if (opts.maxDimension > coupledMaxDim)
            coupledMaxDim = opts.maxDimension;
          return origPrepare(opts);
        });
      try {
        const coupled = solveStructuredRanks({
          size: totalSize,
          weights,
          rounds: Math.max(200, 10 * (2 * totalSize)),
          ranks: [
            { kind: "room", lower: roomLower, upper: roomUpper, lines: [] },
            {
              kind: "rows",
              rows: coupledRows,
              lower: new Float64Array(totalSize - 1),
              upper: new Float64Array(totalSize - 1),
              weights: null,
            },
          ],
        });
        assert.equal(coupled.stopped, "settled");
      } finally {
        spyCoupled.mockRestore();
      }
      assert.equal(coupledMaxDim, totalSize);
    }
  });

  test("implicit diagonal room rows stay unmaterialized until touched and trivial singletons allocate 0 LDL factors", (): void => {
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
    const materialized: number = state.rows.filter((r) => r !== null).length;
    assert.equal(
      materialized,
      0,
      "untouched diagonal room rows must remain implicit (null)",
    );

    // Solving 64 trivial box-only unknowns holding 0 must allocate 0 LDL factors.
    let ldlCreates: number = 0;
    const origPrepare = DenseLinalg.prepareIncrementalLdl.bind(DenseLinalg);
    const spy = vi
      .spyOn(DenseLinalg, "prepareIncrementalLdl")
      .mockImplementation((opts) => {
        ++ldlCreates;
        return origPrepare(opts);
      });
    try {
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
      assert.equal(ldlCreates, 0);
      assert.ok(trivial.step.every((v) => v === 0));
    } finally {
      spy.mockRestore();
    }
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

  test("Round 2 P1 #9: checkRanks rejects NaN in weights, matrix, bounds, and row weights by field while preserving legal open bounds", (): void => {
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

    const nanWeight = checkRanks({
      size: 1,
      start: null,
      rounds: 50,
      weights: Float64Array.of(Number.NaN),
      ranks: [],
    });
    assert.ok(nanWeight !== null && nanWeight.success === false);
    assert.deepEqual(nanWeight.errors[0]!.segments, ["weights", 0]);

    const nanMatrix = checkRanks({
      size: 1,
      start: null,
      rounds: 50,
      weights: Float64Array.of(1),
      ranks: [
        {
          matrix: Float64Array.of(Number.NaN),
          lower: Float64Array.of(0),
          upper: Float64Array.of(1),
          weights: null,
        },
      ],
    });
    assert.ok(nanMatrix !== null && nanMatrix.success === false);
    assert.deepEqual(nanMatrix.errors[0]!.segments, ["ranks", 0, "matrix", 0]);

    const nanLower = checkRanks({
      size: 1,
      start: null,
      rounds: 50,
      weights: Float64Array.of(1),
      ranks: [
        {
          matrix: Float64Array.of(1),
          lower: Float64Array.of(Number.NaN),
          upper: Float64Array.of(1),
          weights: null,
        },
      ],
    });
    assert.ok(nanLower !== null && nanLower.success === false);
    assert.deepEqual(nanLower.errors[0]!.segments, ["ranks", 0, "lower", 0]);

    const nanUpper = checkRanks({
      size: 1,
      start: null,
      rounds: 50,
      weights: Float64Array.of(1),
      ranks: [
        {
          matrix: Float64Array.of(1),
          lower: Float64Array.of(0),
          upper: Float64Array.of(Number.NaN),
          weights: null,
        },
      ],
    });
    assert.ok(nanUpper !== null && nanUpper.success === false);
    assert.deepEqual(nanUpper.errors[0]!.segments, ["ranks", 0, "upper", 0]);

    const nanRowWeight = checkRanks({
      size: 1,
      start: null,
      rounds: 50,
      weights: Float64Array.of(1),
      ranks: [
        {
          matrix: Float64Array.of(1),
          lower: Float64Array.of(0),
          upper: Float64Array.of(1),
          weights: Float64Array.of(Number.NaN),
        },
      ],
    });
    assert.ok(nanRowWeight !== null && nanRowWeight.success === false);
    assert.deepEqual(nanRowWeight.errors[0]!.segments, ["ranks", 0, "weights", 0]);
  });

  test("Round 2 P1 #9: second-rank budget exhaustion rolls back cleanly with exact residuals and zero stale pressures", (): void => {
    // Rank 0 activates x0 >= 0.5 (1 change). Rank 1 has two conflicting rows needing > 1 change -> exhausts rounds=2!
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
          matrix: Float64Array.of(1, 1, 1, -1, 0, 1),
          lower: Float64Array.of(5, 5, 5),
          upper: Float64Array.of(5, 5, 5),
          weights: null,
        },
      ],
    });
    assert.equal(ans.stopped, "rounds");
    // Must roll back to Rank 0's exact prefix solution (x0 = 0.5, x1 = 0).
    assert.ok(Math.abs(ans.step[0]! - 0.5) <= 1e-9);
    assert.ok(Math.abs(ans.step[1]!) <= 1e-9);
    // Original residuals of Rank 1 at (0.5, 0) are [0.5 - 5, 0.5 - 5, 0 - 5] = [-4.5, -4.5, -5].
    assert.ok(Math.abs(ans.missed[1]![0]! + 4.5) <= 1e-9);
    assert.ok(Math.abs(ans.missed[1]![1]! + 4.5) <= 1e-9);
    assert.ok(Math.abs(ans.missed[1]![2]! + 5.0) <= 1e-9);
    // Aborted Rank 1 has no active bounds and zero stale pressures.
    assert.equal(ans.active[1]!.length, 0);
    assert.equal(ans.pressures[1]!.length, 0);
    // Rank 0 active row 0 has exact shortest-vector pressure (0.5), and inactive row 1 is not active.
    assert.deepEqual([...ans.active[0]!], [0]);
    assert.ok(Math.abs(ans.pressures[0]![0]! - 0.5) <= 1e-9);
  });
});

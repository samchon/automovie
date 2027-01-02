import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IQuadraticProgress } from "./IQuadraticProgress";
import { readQuadraticInteriorConvergence } from "./readQuadraticInteriorConvergence";

describe("readQuadraticInteriorConvergence", () => {
  const open: IQuadraticProgress = {
    rt: 0,
    qx: 0,
    bz: 0,
    sz: 0,
    xpx: 0,
    objective: 0,
    dualObjective: 0,
    primalResidual: 1,
    dualResidual: 1,
    primalInfeasibility: 1,
    dualInfeasibility: 1,
    gap: 1,
    relativeGap: 1,
    ratio: 1,
  };

  test("keeps iterating while no criterion holds", () => {
    assert.equal(readQuadraticInteriorConvergence(open, false), 0);
    assert.equal(readQuadraticInteriorConvergence(open, true), 0);
  });

  test("reports a full or reduced solution", () => {
    const solved: IQuadraticProgress = { ...open, gap: 0, primalResidual: 0, dualResidual: 0 };
    assert.equal(readQuadraticInteriorConvergence(solved, false), 1);
    assert.equal(readQuadraticInteriorConvergence(solved, true), 4);
    // 1e-5 passes only the reduced 5e-5 gap and 1e-4 feasibility thresholds.
    const close: IQuadraticProgress = { ...open, gap: 1e-5, primalResidual: 1e-5, dualResidual: 1e-5 };
    assert.equal(readQuadraticInteriorConvergence(close, false), 0);
    assert.equal(readQuadraticInteriorConvergence(close, true), 4);
    // The public solver requires 1e-9 for full gap and primal/dual feasibility.
    const fullSolved: IQuadraticProgress = { ...open, gap: 5e-10, primalResidual: 5e-10, dualResidual: 5e-10 };
    assert.equal(readQuadraticInteriorConvergence(fullSolved, false), 1);
    const aboveFull: IQuadraticProgress = { ...open, gap: 5e-9, primalResidual: 5e-9, dualResidual: 5e-9 };
    assert.equal(readQuadraticInteriorConvergence(aboveFull, false), 0);
  });

  test("reports infeasibility certificates once tau has collapsed", () => {
    const primal: IQuadraticProgress = { ...open, ratio: 1e10, bz: -1, primalInfeasibility: 0 };
    assert.equal(readQuadraticInteriorConvergence(primal, false), 2);
    assert.equal(readQuadraticInteriorConvergence(primal, true), 5);
    const dual: IQuadraticProgress = { ...open, ratio: 1e10, qx: -1, dualInfeasibility: 0 };
    assert.equal(readQuadraticInteriorConvergence(dual, false), 3);
    assert.equal(readQuadraticInteriorConvergence(dual, true), 6);
    // A ratio of 1e8 passes only the reduced 1e7 threshold.
    assert.equal(readQuadraticInteriorConvergence({ ...primal, ratio: 1e8 }, false), 0);
    assert.equal(readQuadraticInteriorConvergence({ ...primal, ratio: 1e8 }, true), 5);
  });
});

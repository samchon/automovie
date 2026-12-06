import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { PHYSICAL_TARGET_LIMITS } from "../physical-simulation/PHYSICAL_TARGET_LIMITS";
import { admitSolvePhysicalTargetForestResidual } from "./admitSolvePhysicalTargetForestResidual";

describe("admitSolvePhysicalTargetForestResidual", () => {
  test("passes a residual within the row budget", () => {
    const residual = [0.1, -0.2];
    assert.equal(admitSolvePhysicalTargetForestResidual(residual), residual);
    const full = new Array<number>(PHYSICAL_TARGET_LIMITS.rows).fill(0);
    assert.equal(admitSolvePhysicalTargetForestResidual(full), full);
  });

  test("refuses an empty residual or one past the budget", () => {
    assert.throws(() => admitSolvePhysicalTargetForestResidual([]), /Invalid articulated target residual budget/);
    assert.throws(
      () => admitSolvePhysicalTargetForestResidual(new Array<number>(PHYSICAL_TARGET_LIMITS.rows + 1).fill(0)),
      /Invalid articulated target residual budget/,
    );
  });
});

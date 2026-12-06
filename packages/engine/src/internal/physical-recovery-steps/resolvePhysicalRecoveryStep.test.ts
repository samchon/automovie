import type { IAutoMoviePhysicalRecoveryState, IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvePhysicalRecoveryStep } from "./resolvePhysicalRecoveryStep";

describe("resolvePhysicalRecoveryStep", () => {
  it("marks only the limb's latest unresolved record in a new list", () => {
    const steps = [step("left", 0), step("right", 1), step("left", 2)];
    const resolved = { time: 2.5, status: "landed" as const };
    const output = resolvePhysicalRecoveryStep(steps, "left", resolved);
    assert.notEqual(output, steps);
    assert.deepEqual(output, [steps[0], steps[1], { ...steps[2], resolved }]);
    assert.equal(steps[2]!.resolved, undefined);
  });

  it("returns the input itself when the limb has no record", () => {
    const steps = [step("left", 0)];
    assert.equal(resolvePhysicalRecoveryStep(steps, "right", { time: 1, status: "cancelled" }), steps);
  });
});

function step(bone: string, start = 0, end = 0.5): IAutoMoviePhysicalRecoveryState["steps"][number] {
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  return { bone, kind: "swing", start, end, from: at, to: at };
}

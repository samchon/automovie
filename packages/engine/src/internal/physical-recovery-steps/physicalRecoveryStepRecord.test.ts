import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalRecoveryStepRecord } from "./physicalRecoveryStepRecord";

describe("physicalRecoveryStepRecord", () => {
  it("finds the limb's latest unresolved record", () => {
    const steps = [
      step("left", 0),
      { ...step("left", 1), resolved: { time: 1.5, status: "landed" as const } },
      step("right", 2),
      step("left", 3),
      { ...step("left", 4), resolved: { time: 4.5, status: "failed" as const } },
    ];
    assert.equal(physicalRecoveryStepRecord(steps, "left"), 3);
    assert.equal(physicalRecoveryStepRecord(steps, "right"), 2);
    assert.equal(physicalRecoveryStepRecord(steps, "hand"), -1);
  });
});

function step(bone: string, start = 0, end = 0.5): IAutoMovieStepPlanner.IStep {
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  return { bone, kind: "swing", start, end, from: at, to: at };
}

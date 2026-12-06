import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalRecoveryLimbSwing } from "./preparePhysicalRecoveryLimbSwing";

describe("preparePhysicalRecoveryLimbSwing", () => {
  it("finds the limb's step under way among the swing and the swings", () => {
    const left = step("left");
    const right = step("right");
    const state = { last: "supported" as const, steps: [], offsets: {}, swing: left, swings: { right } };
    assert.equal(preparePhysicalRecoveryLimbSwing("right")(state), right);
    assert.equal(preparePhysicalRecoveryLimbSwing("left")(state), left);
    assert.equal(preparePhysicalRecoveryLimbSwing("hand")(state), undefined);
    assert.equal(preparePhysicalRecoveryLimbSwing("left")(undefined), undefined);
  });
});

function step(bone: string, start = 0, end = 0.5): IAutoMovieStepPlanner.IStep {
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  return { bone, kind: "swing", start, end, from: at, to: at };
}

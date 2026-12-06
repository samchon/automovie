import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRetimePhysicalRecoveryStep } from "./prepareRetimePhysicalRecoveryStep";

describe("prepareRetimePhysicalRecoveryStep", () => {
  it("moves the start and keeps the duration without changing the input", () => {
    const original = step("left", 1, 1.25);
    const retimed = prepareRetimePhysicalRecoveryStep(original)(3);
    assert.equal(retimed.start, 3);
    assert.equal(retimed.end, 3.25);
    assert.equal(retimed.bone, "left");
    assert.equal(original.start, 1);
  });
});

function step(bone: string, start = 0, end = 0.5): IAutoMovieStepPlanner.IStep {
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  return { bone, kind: "swing", start, end, from: at, to: at };
}

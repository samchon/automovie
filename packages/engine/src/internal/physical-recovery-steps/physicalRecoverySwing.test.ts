import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalRecoverySwing } from "./physicalRecoverySwing";

describe("physicalRecoverySwing", () => {
  it("lists the swing first, then the other swings in lift order", () => {
    const left = step("left");
    const right = step("right");
    const hand = step("hand");
    assert.deepEqual(
      physicalRecoverySwing({ last: "supported", steps: [], offsets: {}, swing: left, swings: { right, hand } }),
      [left, right, hand],
    );
  });

  it("is empty without a state or swings", () => {
    assert.deepEqual(physicalRecoverySwing(undefined), []);
    assert.deepEqual(physicalRecoverySwing({ last: "supported", steps: [], offsets: {} }), []);
  });
});

function step(bone: string, start = 0, end = 0.5): IAutoMovieStepPlanner.IStep {
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  return { bone, kind: "swing", start, end, from: at, to: at };
}

import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { catchTrajectory } from "./catchTrajectory";
import { refuseTrajectory } from "./refuseTrajectory";

describe("catchTrajectory", () => {
  test("wraps a plan in a success", () => {
    const plan = {} as IAutoMovieMotionTrajectory.IPlan;
    const result = catchTrajectory(() => plan);
    assert.ok(result.success && result.plan === plan);
  });

  test("turns the first typed refusal into the failure result", () => {
    const result = catchTrajectory(() => refuseTrajectory("samples", 0, "no samples", "Give a sample."));
    assert.ok(!result.success && result.axis === "samples" && result.reason === "no samples");
  });

  test("lets an engine defect propagate", () => {
    assert.throws(() => catchTrajectory(() => {
      throw new TypeError("defect");
    }), TypeError);
  });
});

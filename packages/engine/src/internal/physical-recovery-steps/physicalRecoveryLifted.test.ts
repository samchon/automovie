import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalRecoveryLifted } from "./physicalRecoveryLifted";

describe("physicalRecoveryLifted", () => {
  it("lists the swinging limbs that are no longer seated", () => {
    assert.deepEqual(
      physicalRecoveryLifted({
        last: "supported",
        steps: [],
        offsets: {},
        swing: step("left"),
        swings: { right: step("right") },
        seating: { right: { seated: true, start: 0 } },
      }),
      ["left"],
    );
    assert.deepEqual(physicalRecoveryLifted(undefined), []);
  });
});

function step(bone: string, start = 0, end = 0.5): IAutoMovieStepPlanner.IStep {
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  return { bone, kind: "swing", start, end, from: at, to: at };
}

import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isSupportTrajectoryFoot } from "./isSupportTrajectoryFoot";

describe("isSupportTrajectoryFoot", () => {
  test("tells the feet from every other bearing part", () => {
    const parts: [IAutoMovieMotionHumanSupport.Part, boolean][] = [
      ["leftFoot", true],
      ["rightFoot", true],
      ["leftKnee", false],
      ["rightHand", false],
      ["seat", false],
    ];
    for (const [part, foot] of parts)
      assert.equal(
        isSupportTrajectoryFoot({ part } as IAutoMovieMotionHumanSupport.IContact),
        foot,
        part,
      );
  });
});

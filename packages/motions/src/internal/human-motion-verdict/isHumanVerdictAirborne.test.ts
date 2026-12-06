import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isHumanVerdictAirborne } from "./isHumanVerdictAirborne";

describe("isHumanVerdictAirborne", () => {
  // The verdict reads only each segment's name and its motion's family.
  function segment(name: string, family?: string): IAutoMovieMotionHumanVerdicts.ISegment {
    return {
      name,
      motion: family === undefined ? {} : { family },
    } as unknown as IAutoMovieMotionHumanVerdicts.ISegment;
  }

  test("reads a swim or a ladder climb as airborne, by family over name", () => {
    assert.equal(isHumanVerdictAirborne([segment("walk"), segment("swim")]), true);
    assert.equal(isHumanVerdictAirborne([segment("ascend", "climbLadder")]), true);
    assert.equal(isHumanVerdictAirborne([segment("swim", "walk")]), false);
  });

  test("reads grounded actions and no actions as not airborne", () => {
    assert.equal(isHumanVerdictAirborne([segment("walk"), segment("sit")]), false);
    assert.equal(isHumanVerdictAirborne([]), false);
  });
});

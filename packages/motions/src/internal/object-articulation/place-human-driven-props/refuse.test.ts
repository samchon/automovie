import type { IAutoMovieMotionHumanPreparedProp } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

/** A held, still prop track. */
const TRACK: IAutoMovieMotionHumanPreparedProp = {
  type: "prop",
  prop: "crank",
  start: 0,
  end: 1,
  position: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
  rotation: { times: [0], width: 4, degree: 0, coefficients: [0, 0, 0, 1] },
};

describe("refuse", () => {
  test("refuses the prop's track parameter with the given reason and fix", () => {
    try {
      refuse(TRACK, "the crank has no driven span", "drive the crank by its handle");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "props.crank.track");
      assert.equal(error.value, "crank");
      assert.equal(error.reason, "the crank has no driven span");
      assert.equal(error.fix, "drive the crank by its handle");
      return;
    }
    assert.fail("expected a refusal");
  });
});

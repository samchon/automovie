import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_ARM_FRAME_STEP } from "../kinematics/HUMAN_ARM_FRAME_STEP";
import { closeHumanArmPaceDuration } from "./closeHumanArmPaceDuration";

/** One rounded division and one rounded multiplication at unit time scale. */
const ROUNDING: number = 2 * Number.EPSILON;

describe("closeHumanArmPaceDuration", () => {
  test("closes a span on the first admission frame strictly after it", () => {
    for (const frames of [0, 1, 4]) {
      // A span on a frame advances by one frame.
      assert.ok(
        nclose(
          closeHumanArmPaceDuration(frames * HUMAN_ARM_FRAME_STEP),
          (frames + 1) * HUMAN_ARM_FRAME_STEP,
          ROUNDING,
        ),
      );
      // A span between two frames closes on the later one.
      for (const share of [0.25, 0.75])
        assert.ok(
          nclose(
            closeHumanArmPaceDuration((frames + share) * HUMAN_ARM_FRAME_STEP),
            (frames + 1) * HUMAN_ARM_FRAME_STEP,
            ROUNDING,
          ),
        );
    }
  });

  test("leaves an unbounded span unbounded", () => {
    assert.equal(closeHumanArmPaceDuration(Infinity), Infinity);
  });
});

import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmObservationArcs } from "./prepareHumanArmObservationArcs";
import { prepareHumanArmObservationLongest } from "./prepareHumanArmObservationLongest";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationLongest", () => {
  test("equals the maximum of elbow, wrist, and fingertip arcs and is symmetric under reversal", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const base: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
    const from: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
      hand: [0, 0, 0],
    };
    const to: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [45, 20, 0],
      lower: [60, 0, 0],
      hand: [15, 0, 0],
    };
    const arcs = prepareHumanArmObservationArcs(body, "left", false);
    const longest = prepareHumanArmObservationLongest(body, "left");

    assert.equal(longest(base, from, from), 0);
    const breakdown = arcs(base, from, to);
    const forward: number = longest(base, from, to);
    const reverse: number = longest(base, to, from);
    assert.equal(
      forward,
      Math.max(breakdown.elbow, breakdown.wrist, breakdown.tip),
    );
    assert.ok(forward > 0.2);
    assert.ok(Math.abs(forward - reverse) < 1e-6);
  });
});

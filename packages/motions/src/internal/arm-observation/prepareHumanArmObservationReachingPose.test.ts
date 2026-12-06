import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";
import { prepareHumanArmObservationArcs } from "./prepareHumanArmObservationArcs";
import { prepareHumanArmObservationReachingPose } from "./prepareHumanArmObservationReachingPose";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationReachingPose", () => {
  test("matches aimed timing on wrist arc and enforces peak/maximumSpeed floor when capped", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const base: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
    const from: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
      hand: [0, 0, 0],
    };
    const to: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [60, 0, 0],
      lower: [80, 0, 0],
      hand: [0, 0, 0],
    };

    const arcs = prepareHumanArmObservationArcs(body, "right", true);
    const { wrist, peak } = arcs(base, from, to);
    const expectedAimed: number = prepareHumanTimingAimed(0)(wrist);

    const uncapped = prepareHumanArmObservationReachingPose(body, "right");
    const tightCap: number = 0.2;
    const capped = prepareHumanArmObservationReachingPose(
      body,
      "right",
      tightCap,
    );

    assert.ok(Math.abs(uncapped(base, from, to) - expectedAimed) < 1e-6);
    assert.ok(
      Math.abs(
        capped(base, from, to) - Math.max(expectedAimed, peak / tightCap),
      ) < 1e-9,
    );
    assert.ok(capped(base, from, to) > uncapped(base, from, to));
  });
});

import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanArmObservationArcsRate } from "./IHumanArmObservationArcsRate";
import { prepareHumanArmObservationArcs } from "./prepareHumanArmObservationArcs";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationArcs", () => {
  test("produces zero arcs for identical poses and matches circular arc length on pure elbow flexion", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const base: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
    const restArm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
      hand: [0, 0, 0],
    };
    const flexedArm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [90, 0, 0],
      hand: [0, 0, 0],
    };

    const untimed = prepareHumanArmObservationArcs(body, "right", false);
    const timed = prepareHumanArmObservationArcs(body, "right", true);

    const zero: IHumanArmObservationArcsRate = untimed(base, restArm, restArm);
    assert.equal(zero.elbow, 0);
    assert.equal(zero.wrist, 0);
    assert.equal(zero.tip, 0);
    assert.equal(zero.peak, 0);

    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(base);
    const forearmLength: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      ),
    );
    const expectedQuarterArc: number = (Math.PI / 2) * forearmLength;

    const forward: IHumanArmObservationArcsRate = untimed(
      base,
      restArm,
      flexedArm,
    );
    const reverse: IHumanArmObservationArcsRate = untimed(
      base,
      flexedArm,
      restArm,
    );
    assert.ok(forward.elbow < 1e-6);
    assert.ok(Math.abs(forward.wrist - expectedQuarterArc) < 0.005);
    assert.ok(forward.tip > forward.wrist);
    assert.equal(forward.peak, 0);
    assert.ok(Math.abs(forward.wrist - reverse.wrist) < 1e-6);
    assert.ok(Math.abs(forward.tip - reverse.tip) < 1e-6);

    const timedForward: IHumanArmObservationArcsRate = timed(
      base,
      restArm,
      flexedArm,
    );
    assert.ok(Math.abs(timedForward.wrist - forward.wrist) < 0.002);
    assert.ok(Math.abs(timedForward.peak - 1.875 * timedForward.wrist) < 0.05);
  });
});

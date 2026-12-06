import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmObservationReachingGoal } from "./prepareHumanArmObservationReachingGoal";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationReachingGoal", () => {
  test("takes longer for a farther wrist goal and respects a stricter maximumSpeed cap", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const entry = motionActionContext(body, {}).entry;
    const posture: IAutoMovieMotionHumanPosture = entry.posture;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      entry.pose,
    );
    const restWrist = bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    const restArm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
      hand: [0, 0, 0],
    };

    const nearGoal: IAutoMovieHumanLimbGoal = {
      point: { x: restWrist.x, y: restWrist.y + 0.05, z: restWrist.z + 0.05 },
    };
    const farGoal: IAutoMovieHumanLimbGoal = {
      point: { x: restWrist.x, y: restWrist.y + 0.35, z: restWrist.z + 0.35 },
    };

    const uncapped = prepareHumanArmObservationReachingGoal(body, "right");
    const slow = prepareHumanArmObservationReachingGoal(body, "right", 0.25);

    const tNear: number = uncapped(posture, restArm, nearGoal);
    const tFar: number = uncapped(posture, restArm, farGoal);
    const tFarSlow: number = slow(posture, restArm, farGoal);

    assert.ok(tFar > tNear);
    assert.ok(tFarSlow > tFar);
  });
});

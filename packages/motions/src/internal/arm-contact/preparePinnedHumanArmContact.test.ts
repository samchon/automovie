import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import type { IContext } from "../arm-trajectory/human-arm-trajectory-model/IContext";
import { preparePinnedHumanArmContact } from "./preparePinnedHumanArmContact";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("preparePinnedHumanArmContact", () => {
  test("returns true unconditionally when site is absent or lacks freedom, and enforces fixed hand rotation when pinned", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const pose: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    const handWorldRot: IAutoMovieQuaternion =
      bones[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
    const setup = prepareHumanArmSetup(body, "right");
    const encode = prepareEncodeHumanArm(setup);
    const restArm = prepareHumanArmAnglesAngles("right")(pose);
    const qRest: number[] = encode(restArm);
    const qTurned: number[] = encode({
      upper: restArm.upper,
      lower: restArm.lower,
      hand: [restArm.hand[0] + 40, restArm.hand[1], restArm.hand[2]],
    });

    const buildContext = prepareHumanArmTrajectoryContext(body, ["right"]);
    const context: IContext = buildContext({
      body,
      times: [0, 1],
      bases: [
        { pose, others: [] },
        { pose, others: [] },
      ],
      arms: [
        {
          side: "right",
          rest: restArm,
          sites: [
            undefined,
            {
              point: bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
              contact: { x: 0, y: 0, z: 0 },
              disc: 0,
              rotation: handWorldRot,
              freedom: { type: "fixed" },
            },
          ],
        },
      ],
    });

    const freeCheck = preparePinnedHumanArmContact(context, 0, 0);
    assert.equal(freeCheck(qRest), true);
    assert.equal(freeCheck(qTurned), true);

    const pinnedCheck = preparePinnedHumanArmContact(context, 0, 1);
    assert.equal(pinnedCheck(qRest), true);
    assert.equal(pinnedCheck(qTurned), false);
  });
});

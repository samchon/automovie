import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTrunkHeadHangingArms } from "./prepareTrunkHeadHangingArms";

describe("prepareTrunkHeadHangingArms", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const before: IAutoMovieMotionHumanPosture = context.entry.posture;
  const hang = prepareTrunkHeadHangingArms(context);
  const bowed: IAutoMovieMotionHumanPosture = { ...before, joints: { ...before.joints, spine: [25, 0, 0], chest: [15, 0, 0] } };

  test("returns an unchanged posture as it is", () => {
    assert.equal(hang(before, before), before);
  });

  test("re-poses only free upper and lower arms when the trunk bows", () => {
    const after: IAutoMovieMotionHumanPosture = hang(before, bowed);
    assert.deepEqual(after.joints.spine, [25, 0, 0]);
    assert.deepEqual(after.root, bowed.root);
    assert.notDeepEqual(after.joints.leftUpperArm, bowed.joints.leftUpperArm);
  });

  test("leaves an arm that a limb goal places", () => {
    const placed: IAutoMovieMotionHumanPosture = { ...bowed, limbs: { ...bowed.limbs, leftArm: { point: { x: 0.3, y: 1, z: 0.4 } } } } as IAutoMovieMotionHumanPosture;
    const after: IAutoMovieMotionHumanPosture = hang(before, placed);
    assert.deepEqual(after.joints.leftUpperArm, placed.joints.leftUpperArm);
    assert.deepEqual(after.joints.leftLowerArm, placed.joints.leftLowerArm);
  });
});

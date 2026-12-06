import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanGripFrame } from "./prepareHumanGripFrame";

describe("prepareHumanGripFrame", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const bones = body.poseResolution.resolveMap(context.entry.pose);

  test("reads mirrored left and right hand grip frames and worn bone frames without sharing mutable rotations", () => {
    const leftGrip = prepareHumanGripFrame(body, { side: "left" })(bones);
    const rightGrip = prepareHumanGripFrame(body, { side: "right" })(bones);

    assert.ok(leftGrip.position.x > 0 && rightGrip.position.x < 0);
    assert.ok(Math.abs(leftGrip.position.x + rightGrip.position.x) < 1e-5);

    const wornHead = prepareHumanGripFrame(body, { side: "left", bone: "head" })(bones);
    const headBone = bones[AutoMovieEngineBoneIndex.head]!;
    assert.ok(vclose(wornHead.position, headBone.worldPosition, 1e-12));
    assert.ok(qclose(wornHead.rotation, headBone.worldRotation, 1e-12));

    leftGrip.rotation.w = -99;
    assert.ok(
      qclose(
        prepareHumanGripFrame(body, { side: "left" })(bones).rotation,
        bones[AutoMovieEngineBoneIndex.leftHand]!.worldRotation,
        1e-12,
      ),
    );
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("instep sockets", () => {
  /**
   * Place each instep on the top of its foot, between the ankle and the toes.
   *
   * Scenarios:
   *
   * 1. On the standing canonical body, each instep lies on the foot bone,
   *    above its ball and sole sockets by more than 3 cm, and ahead of the
   *    ankle but behind the toe socket.
   * 2. Its normal points up and its forward along the foot.
   * 3. The left instep mirrors the right across the median plane within 5 mm,
   *    the stock feet's own hull difference.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the dorsal place, the frame's axes and the mirror.
   * @evidence contracts/development/testing.md#behavioral-verification The canonical body's resolved sockets are read in the standing pose.
   * @evidence contracts/development/testing.md#independent-expectations The sole, ball and toe sockets and the ankle bound the dorsum independently of the instep's ray.
   */
  test("places each instep on the top of its foot", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const sockets = body.surfaces.sockets;
    const standing = motionActionContext(body, {});
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      standing.entry.pose,
    );
    const world = (name: keyof typeof sockets): IAutoMovieVector3 =>
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        sockets[name],
      )(bones[AutoMovieEngineBoneIndex[sockets[name].bone]]!);
    for (const Side of ["Left", "Right"] as const) {
      const instep = sockets[`instep${Side}`];
      assert.equal(instep.bone, `${Side.toLowerCase()}Foot`);
      const at: IAutoMovieVector3 = world(`instep${Side}`);
      const ankle: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[`${Side.toLowerCase()}Foot` as const]]!.worldPosition;
      assert.ok(at.y > world(`ball${Side}`).y + 0.03, `${Side} instep above the ball`);
      assert.ok(at.y > world(`sole${Side}`).y + 0.03, `${Side} instep above the sole`);
      assert.ok(at.z > ankle.z && at.z < world(`toe${Side}`).z, `${Side} instep between ankle and toe`);
      assert.ok(instep.normal.y > 0.9, `${Side} instep faces up`);
      assert.ok(instep.forward!.z > 0.9, `${Side} instep forward along the foot`);
    }
    const left: IAutoMovieVector3 = sockets.instepLeft.point;
    const right: IAutoMovieVector3 = sockets.instepRight.point;
    assert.ok(nclose(left.x, -right.x, 0.005) && nclose(left.y, right.y, 0.005) && nclose(left.z, right.z, 0.005));
  });
});

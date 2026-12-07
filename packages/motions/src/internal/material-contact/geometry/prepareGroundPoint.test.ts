import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareGroundPoint } from "./prepareGroundPoint";

describe("prepareGroundPoint", () => {
  test("finds the lowest exterior collider point on the requested bones and shifts rigidly with root height", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const bones = preparePoseBones(body)(ctx.entry.pose);

    const standingFoot = prepareGroundPoint(body, ["leftFoot", "leftToes"])(bones)!;
    const raisedCtx = motionActionContext(body, {}, { at: { x: 0, y: 0.4, z: 0 } });
    const raisedBones = preparePoseBones(body)(raisedCtx.entry.pose);
    const raisedFoot = prepareGroundPoint(body, ["leftFoot", "leftToes"])(raisedBones)!;

    assert.ok(nclose(standingFoot.y, 0, 0.02));
    assert.ok(nclose(raisedFoot.y - standingFoot.y, 0.4, 1e-9));
    assert.equal(prepareGroundPoint(body, [])(bones), undefined);
  });
});

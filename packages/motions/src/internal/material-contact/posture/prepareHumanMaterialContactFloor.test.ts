import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareHumanMaterialContactFloor } from "./prepareHumanMaterialContactFloor";

describe("prepareHumanMaterialContactFloor", () => {
  test("measures signed clearance to a horizontal floor of height h and tracks floor elevation linearly", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const readFloor = prepareHumanMaterialContactFloor(body, ["leftFoot", "leftToes"]);

    const onGround = readFloor(ctx.entry.posture, 0)!;
    const lowerFloor = readFloor(ctx.entry.posture, -0.25)!;

    assert.deepEqual(onGround.normal, { x: 0, y: 1, z: 0 });
    assert.ok(nclose(lowerFloor.clearance - onGround.clearance, 0.25, 1e-9));
  });
});

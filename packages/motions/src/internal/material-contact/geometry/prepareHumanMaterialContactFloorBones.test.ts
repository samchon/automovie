import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareHumanMaterialContactFloorBones } from "./prepareHumanMaterialContactFloorBones";

describe("prepareHumanMaterialContactFloorBones", () => {
  test("projects the lowest collider anchor to y = 0 with signed clearance relative to floor height", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const bones = preparePoseBones(body)(ctx.entry.pose);
    const readBones = prepareHumanMaterialContactFloorBones(body, [
      "rightFoot",
      "rightToes",
    ]);

    const onZero = readBones(bones, 0)!;
    const onStep = readBones(bones, 0.2)!;

    assert.equal(onZero.point.y, 0);
    assert.deepEqual(onZero.normal, HUMAN_MATERIAL_CONTACT_NORMAL);
    assert.ok(nclose(onZero.clearance - onStep.clearance, 0.2, 1e-9));
    assert.equal(prepareHumanMaterialContactFloorBones(body, [])(bones, 0), undefined);
  });
});

import { AutoMovieEnginePhysics } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareHumanMaterialContactBody } from "./prepareHumanMaterialContactBody";

describe("prepareHumanMaterialContactBody", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const contact = AutoMovieEnginePhysics.preparePhysicalShapeFaceContact(
    { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    [
      { x: -1, y: 0, z: -1 },
      { x: 1, y: 0, z: -1 },
      { x: 1, y: 0, z: 1 },
      { x: -1, y: 0, z: 1 },
    ],
  );

  test("selects the minimum-clearance shape in the receiving face frame and returns undefined for empty bone lists", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const bones = preparePoseBones(body)(ctx.entry.pose);

    assert.equal(
      prepareHumanMaterialContactBody(body, [], contact)(bones, {
        position: { x: 0, y: 0, z: 0 },
        rotation: identity,
      }),
      undefined,
    );

    const readFoot = prepareHumanMaterialContactBody(
      body,
      ["leftFoot", "leftToes"],
      contact,
    );
    const atGround = readFoot(bones, {
      position: { x: 0, y: 0, z: 0 },
      rotation: identity,
    })!;
    const raisedFace = readFoot(bones, {
      position: { x: 0, y: 0.15, z: 0 },
      rotation: identity,
    })!;

    assert.deepEqual(atGround.normal, HUMAN_MATERIAL_CONTACT_NORMAL);
    assert.ok(nclose(atGround.clearance - raisedFace.clearance, 0.15, 1e-6));
  });
});

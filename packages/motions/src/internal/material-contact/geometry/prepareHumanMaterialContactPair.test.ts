import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanMaterialContactPair } from "./prepareHumanMaterialContactPair";

describe("prepareHumanMaterialContactPair", () => {
  test("finds reciprocal exterior contact witnesses for opposing normals and rejects co-directional normals or tight tolerances", async () => {
    const body = await humanFixtureBody("m-average");
    const leftPerson = motionActionContext(body, {}, { at: { x: -0.32, y: 0, z: 0 } });
    const rightPerson = motionActionContext(body, {}, { at: { x: 0.32, y: 0, z: 0 } });
    const bonesA = preparePoseBones(body)(leftPerson.entry.pose);
    const bonesB = preparePoseBones(body)(rightPerson.entry.pose);

    const readPair = prepareHumanMaterialContactPair(
      body,
      "leftUpperArm",
      body,
      "rightUpperArm",
    );

    // Same-side normals have dot >= 0 -> rejected immediately.
    assert.equal(
      readPair(bonesA, bonesB, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 1.0),
      undefined,
    );

    const found = readPair(
      bonesA,
      bonesB,
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      1.0,
    );
    assert.ok(found !== undefined);
    assert.equal(found!.first.bone, "leftUpperArm");
    assert.equal(found!.second.bone, "rightUpperArm");
    assert.ok(nclose(found!.first.clearance, found!.second.clearance, 1e-12));

    // Tight tolerance smaller than actual separation rejects the pair.
    assert.equal(
      readPair(bonesA, bonesB, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, 1e-4),
      undefined,
    );
  });
});

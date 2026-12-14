import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { footloose } from "./footloose";

describe("footloose", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const pose = prepareResolveHumanPosture(body)(posture).pose;
  const hips = preparePoseBones(body, ["hips"])(pose)[AutoMovieCoreBoneIndex.hips]!;

  test("hangs each free leg from the hips in their frame, unplanted, and keeps a leg already on a frame", () => {
    const on = { ...posture.limbs.rightLeg!, on: "chest" as const };
    const loosed = footloose(body, { ...posture, limbs: { ...posture.limbs, rightLeg: on } }, pose);
    const left = loosed.limbs.leftLeg!;
    assert.equal(left.on, "hips");
    assert.equal("planted" in left, false);
    const world = AutoMovieCoreVector3.add(hips.worldPosition, AutoMovieCoreQuaternion.rotateVector(hips.worldRotation, left.point));
    assert.ok(vclose(world, posture.limbs.leftLeg!.point, 1e-12));
    assert.equal(loosed.limbs.rightLeg, on);
  });
});

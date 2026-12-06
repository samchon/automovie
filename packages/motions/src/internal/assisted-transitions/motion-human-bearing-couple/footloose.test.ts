import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { footloose } from "./footloose";

describe("footloose", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const pose = prepareResolveHumanPosture(body)(posture).pose;
  const hips = preparePoseBones(body, ["hips"])(pose)[AutoMovieEngineBoneIndex.hips]!;

  test("hangs each free leg from the hips in their frame, unplanted, and keeps a leg already on a frame", () => {
    const on = { ...posture.limbs.rightLeg!, on: "chest" as const };
    const loosed = footloose(body, { ...posture, limbs: { ...posture.limbs, rightLeg: on } }, pose);
    const left = loosed.limbs.leftLeg!;
    assert.equal(left.on, "hips");
    assert.equal("planted" in left, false);
    const world = AutoMovieEngineVector3.add(hips.worldPosition, AutoMovieEngineQuaternion.rotateVector(hips.worldRotation, left.point));
    assert.ok(vclose(world, posture.limbs.leftLeg!.point, 1e-12));
    assert.equal(loosed.limbs.rightLeg, on);
  });
});

import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkBones } from "./prepareHumanTrunkBones";

test("reads the asked bones in the asked order, a repeated bone twice, with the hips at the posture's root", async () => {
  const body = await humanFixtureBody("m-average");
  const root = { x: 0.3, y: body.measure.hipHeight, z: -0.2 };
  const standing: IAutoMovieMotionHumanPosture = { root, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const read = prepareHumanTrunkBones({ body, bones: ["head", "hips", "head"] } as never)(standing);
  assert.deepEqual(read.map((bone) => bone.bone), ["head", "hips", "head"]);
  assert.equal(read[0], read[2]);
  const hips = read[1]!.worldPosition;
  assert.ok(Math.abs(hips.x - root.x) < 1e-12 && Math.abs(hips.y - root.y) < 1e-12 && Math.abs(hips.z - root.z) < 1e-12);
  assert.ok(read[0]!.worldPosition.y > hips.y);
});

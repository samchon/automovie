import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, test } from "../../../../../test/src/support/unit";
import { prepareHumanTrunkBones } from "./prepareHumanTrunkBones";

test("reads the asked bones in the asked order, a repeated bone twice, with the hips at the posture's root plus rest offset", async () => {
  const body = await humanFixtureBody("m-average");
  const root = { x: 0.3, y: 0.1, z: -0.2 };
  const standing: IAutoMovieMotionHumanPosture = { root, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const read = prepareHumanTrunkBones({ body, bones: ["head", "hips", "head"] } as never)(standing);
  assert.deepEqual(read.map((bone) => bone.bone), ["head", "hips", "head"]);
  assert.equal(read[0], read[2]);
  const hips = read[1]!.worldPosition;
  const expectedHips = AutoMovieEngineVector3.add(
    root,
    body.rest[AutoMovieEngineBoneIndex.hips]!,
  );
  assert.ok(vclose(hips, expectedHips, 1e-12));
  assert.ok(read[0]!.worldPosition.y > hips.y);
});

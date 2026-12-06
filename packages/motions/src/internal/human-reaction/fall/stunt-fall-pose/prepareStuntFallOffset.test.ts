import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../../../locomotion/prepareStandPosture";
import { prepareStuntFallOffset } from "./prepareStuntFallOffset";

test("places the displayed hips at the root plus the offset (round trip)", () => {
  const body = motionHumanBody("m-average");
  const offset = prepareStuntFallOffset(body);
  const resolve = prepareResolveHumanPosture(body);
  const bones = preparePoseBones(body, ["hips"]);
  for (const [root, yaw] of [[{ x: 3, y: 0.2, z: -1 }, 0], [{ x: -2, y: 0, z: 5 }, 135]] as const) {
    const posture = prepareStandPosture(body)(root, yaw);
    const hips = bones(resolve(posture).pose)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    const shift = offset(posture);
    assert.ok(
      Math.abs(hips.x - posture.root.x - shift.x) < 1e-9 &&
        Math.abs(hips.y - posture.root.y - shift.y) < 1e-9 &&
        Math.abs(hips.z - posture.root.z - shift.z) < 1e-9,
      String(yaw),
    );
  }
});

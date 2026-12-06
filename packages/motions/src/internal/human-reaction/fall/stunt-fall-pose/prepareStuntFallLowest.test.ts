import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanColliderMinima } from "../../../collider-placement/bounds/prepareHumanColliderMinima";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../../../locomotion/prepareStandPosture";
import { prepareStuntFallLowest } from "./prepareStuntFallLowest";

const body = motionHumanBody("m-average");

test("reads the placed body's lowest collider point less its root height", () => {
  const lowest = prepareStuntFallLowest(body);
  const minimum = prepareHumanColliderMinima(body);
  const bones = preparePoseBones(body);
  const resolve = prepareResolveHumanPosture(body);
  for (const [at, yaw] of [[{ x: 0, y: 0, z: 0 }, 0], [{ x: 2, y: 1.5, z: -3 }, 70]] as const) {
    const posture = prepareStandPosture(body)(at, yaw);
    const placed = minimum(bones(resolve(posture).pose))[0]!;
    assert.ok(Math.abs(lowest(posture) - (placed - posture.root.y)) < 1e-9, String(yaw));
  }
});


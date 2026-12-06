import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanGazeBones } from "./prepareHumanGazeBones";
import { prepareHumanGazeDirection } from "./prepareHumanGazeDirection";

describe("prepareHumanGazeDirection", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const bones = prepareHumanGazeBones(body, "direction")(posture);
  const eyes = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(bones[AutoMovieEngineBoneIndex.leftEye]!.worldPosition, bones[AutoMovieEngineBoneIndex.rightEye]!.worldPosition),
    0.5,
  );
  const hips = bones[AutoMovieEngineBoneIndex.hips]!.worldRotation;
  const at = (local: { x: number; y: number; z: number }) =>
    AutoMovieEngineVector3.add(eyes, AutoMovieEngineQuaternion.rotateVector(hips, local));
  const direction = prepareHumanGazeDirection(body);

  test("reads the point's azimuth and elevation from the eyes in the pelvis frame, left and down positive", () => {
    const left = direction(posture, at({ x: 1, y: 0, z: 1 }));
    assert.ok(nclose(left.yaw, 45, 1e-9) && nclose(left.pitch, 0, 1e-9));
    const down = direction(posture, at({ x: 0, y: -1, z: Math.sqrt(3) }));
    assert.ok(nclose(down.yaw, 0, 1e-9) && nclose(down.pitch, 30, 1e-9));
  });
});

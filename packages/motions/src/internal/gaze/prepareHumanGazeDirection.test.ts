import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanGazeBones } from "./prepareHumanGazeBones";
import { prepareHumanGazeDirection } from "./prepareHumanGazeDirection";

describe("prepareHumanGazeDirection", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const bones = prepareHumanGazeBones(body, "direction")(posture);
  const eyes = AutoMovieCoreVector3.scale(
    AutoMovieCoreVector3.add(bones[AutoMovieCoreBoneIndex.leftEye]!.worldPosition, bones[AutoMovieCoreBoneIndex.rightEye]!.worldPosition),
    0.5,
  );
  const hips = bones[AutoMovieCoreBoneIndex.hips]!.worldRotation;
  const at = (local: { x: number; y: number; z: number }) =>
    AutoMovieCoreVector3.add(eyes, AutoMovieCoreQuaternion.rotateVector(hips, local));
  const direction = prepareHumanGazeDirection(body);

  test("reads the point's azimuth and elevation from the eyes in the pelvis frame, left and down positive", () => {
    const left = direction(posture, at({ x: 1, y: 0, z: 1 }));
    assert.ok(nclose(left.yaw, 45, 1e-9) && nclose(left.pitch, 0, 1e-9));
    const down = direction(posture, at({ x: 0, y: -1, z: Math.sqrt(3) }));
    assert.ok(nclose(down.yaw, 0, 1e-9) && nclose(down.pitch, 30, 1e-9));
  });
});

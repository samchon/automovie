import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanBendTrunk", () => {
  test("translates resolved trunk bones rigidly with root and mirrors x/z under 180 degree yaw", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const readTrunk = prepareHumanBendTrunk(body, false);

    const base: IAutoMovieMotionHumanBend.ITrunk = readTrunk({
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
    });
    const shift: IAutoMovieVector3 = { x: 0.5, y: 0.2, z: -0.3 };
    const shifted: IAutoMovieMotionHumanBend.ITrunk = readTrunk({
      root: shift,
      yaw: 0,
    });

    const baseBones = body.poseResolution.resolveMap(base.pose);
    const shiftedBones = body.poseResolution.resolveMap(shifted.pose);
    const baseShoulder = baseBones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const shiftedShoulder = shiftedBones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;

    const delta = AutoMovieEngineVector3.subtract(shiftedShoulder, baseShoulder);
    assert.ok(Math.abs(delta.x - shift.x) < 1e-9);
    assert.ok(Math.abs(delta.y - shift.y) < 1e-9);
    assert.ok(Math.abs(delta.z - shift.z) < 1e-9);

    const turned: IAutoMovieMotionHumanBend.ITrunk = readTrunk({
      root: { x: 0, y: 0, z: 0 },
      yaw: 180,
    });
    const turnedBones = body.poseResolution.resolveMap(turned.pose);
    const turnedShoulder = turnedBones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    assert.ok(Math.abs(turnedShoulder.x + baseShoulder.x) < 1e-6);
    assert.ok(Math.abs(turnedShoulder.y - baseShoulder.y) < 1e-6);
    assert.ok(Math.abs(turnedShoulder.z + baseShoulder.z) < 1e-6);
  });
});

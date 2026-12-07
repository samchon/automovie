import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { danceFootworkCarry } from "./danceFootworkCarry";

describe("danceFootworkCarry", () => {
  test("back-solves root so world hips track the requested path and heading while leaving leg joints to foot rows", async () => {
    const body = await humanFixtureBody("m-average");
    const restHips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
    const primitive: IAutoMovieMotionHumanPrimitive = danceFootworkCarry(
      body,
      2,
      (t: number): IAutoMovieVector3 => ({ x: 0.5 * t, y: 0.95, z: -0.25 * t }),
      (t: number): number => 45 * t,
      (): IAutoMovieMotionHumanPosture["joints"] => ({
        spine: [15, 0, 0],
        leftUpperLeg: [80, 0, 0],
      }),
    );

    const base: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { leftUpperLeg: [10, 0, 0], head: [5, 0, 0] },
      limbs: {},
    };
    const written: IAutoMovieMotionHumanPosture = primitive.write(base, 2);

    assert.equal(written.yaw, 90);
    assert.deepEqual(written.joints.spine, [15, 0, 0]);
    assert.deepEqual(written.joints.leftUpperLeg, [10, 0, 0]);
    assert.deepEqual(written.joints.head, [5, 0, 0]);

    // Turning +90 deg about +Y maps restHips into world (+restHips.z, restHips.y, -restHips.x).
    const turnedRest: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
      restHips,
    );
    const worldHips: IAutoMovieVector3 = AutoMovieEngineVector3.add(written.root, turnedRest);
    assert.ok(Math.abs(worldHips.x - 1.0) <= 1e-9);
    assert.ok(Math.abs(worldHips.y - 0.95) <= 1e-9);
    assert.ok(Math.abs(worldHips.z - -0.5) <= 1e-9);
  });
});

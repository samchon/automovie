import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanGazeAim } from "./prepareHumanGazeAim";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanGazeAim", () => {
  test("leaves trunk, head, and eyes untouched at zero weights and turns symmetrically toward left and right targets", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const aim = prepareHumanGazeAim(body, "trunk");
    const targetLeft = { x: 2, y: 1.6, z: 3 };
    const targetRight = { x: -2, y: 1.6, z: 3 };

    const zeroed = aim(standing, targetLeft, { trunk: 0, head: 0, eyes: 0 });
    assert.deepEqual(zeroed.joints.chest, standing.joints.chest ?? [0, 0, 0]);
    assert.deepEqual(zeroed.joints.spine, standing.joints.spine ?? [0, 0, 0]);
    assert.deepEqual(zeroed.joints.head, standing.joints.head ?? [0, 0, 0]);

    const fullLeft = aim(standing, targetLeft, { trunk: 1, head: 1, eyes: 1 });
    const fullRight = aim(standing, targetRight, { trunk: 1, head: 1, eyes: 1 });
    // Mirror symmetry across the sagittal plane (x -> -x flips twist signs).
    assert.ok(fullLeft.joints.head![2] > 0);
    assert.ok(nclose(fullLeft.joints.head![2], -fullRight.joints.head![2], 1e-6));
    assert.ok(nclose(fullLeft.joints.chest![2], -fullRight.joints.chest![2], 1e-6));
    assert.ok(nclose(fullLeft.joints.leftEye![2], -fullRight.joints.rightEye![2], 1e-6));

    // "eyes" recruitment leaves chest and spine twist unchanged.
    const eyesOnly = prepareHumanGazeAim(body, "eyes")(
      standing,
      targetLeft,
      { trunk: 1, head: 1, eyes: 1 },
    );
    assert.deepEqual(eyesOnly.joints.chest, standing.joints.chest ?? [0, 0, 0]);
    assert.deepEqual(eyesOnly.joints.spine, standing.joints.spine ?? [0, 0, 0]);
  });

  test.each([60, 90, 120])("brings both displayed eyes onto a point %s degrees to a side", async (degrees: number) => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const posed: ReturnType<typeof preparePosedHumanFrame> = preparePosedHumanFrame(body);
    for (const side of [1, -1]) {
      const angle: number = (side * degrees * Math.PI) / 180;
      const point: IAutoMovieVector3 = { x: 3 * Math.sin(angle), y: 1.6, z: 3 * Math.cos(angle) };
      const aimed: IAutoMovieMotionHumanPosture = prepareHumanGazeAim(body, "trunk")(
        standing,
        point,
        { trunk: 1, head: 1, eyes: 1 },
      );
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(posed(aimed));
      for (const eye of ["leftEye", "rightEye"] as const) {
        const bone: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[eye]]!;
        const off: number = (AutoMovieCoreVector3.angleBetween(
          AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, { x: 0, y: 0, z: 1 }),
          AutoMovieCoreVector3.subtract(point, bone.worldPosition),
        ) * 180) / Math.PI;
        assert.ok(off <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE, `${eye} ${side * degrees}: ${off} degrees, ${JSON.stringify(aimed.joints)}`);
      }
    }
  });
});

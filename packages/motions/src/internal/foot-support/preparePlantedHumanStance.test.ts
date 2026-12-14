import { nclose } from "@automovie/config";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparePlantedHumanStance } from "./preparePlantedHumanStance";

test("recovers only the bearing foot and preserves an authored anchor", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
    joints: { ...context.entry.posture.joints, leftLowerLeg: [25, 0, 0] },
  };
  const frames: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    prepareAssembleHumanPosture(body)(posture).pose,
  );
  const recover: ReturnType<typeof preparePlantedHumanStance> =
    preparePlantedHumanStance({
      ...context,
      entry: {
        ...context.entry,
        posture,
        feet: {
          left: { ...context.entry.feet.left, planted: true },
          right: { ...context.entry.feet.right, planted: false },
        },
      },
    });
  let unused: number = 0;
  Object.defineProperty(posture.joints, "rightLowerLeg", {
    get(): [number, number, number] {
      ++unused;
      return [0, 0, 0];
    },
  });
  const recovered: IAutoMovieMotionHumanPosture = recover(posture, 1);
  const foot: IAutoMovieHumanLimbGoal | undefined = recovered.limbs.leftLeg;
  assert.ok(foot?.planted && foot.rotation);
  assert.equal(recovered.limbs.rightLeg, undefined);
  // The same ordered metre-scale links and unit rotations agree to 1e-12.
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(nclose(foot.point[axis],
      frames[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition[axis], 1e-12));
    assert.ok(nclose(foot.bend[axis],
      frames[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition[axis], 1e-12));
  }
  for (const axis of ["x", "y", "z", "w"] as const)
    assert.ok(nclose(foot.rotation[axis],
      frames[AutoMovieEngineBoneIndex.leftFoot]!.worldRotation[axis], 1e-12));
  assert.equal(recover(recovered, 0).limbs.leftLeg, foot);
  assert.equal(unused, 0);
});

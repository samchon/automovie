import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import { AutoMovieMotionHumanPose } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareWalkSwingSeams } from "../internal/body-kinematics/prepareWalkSwingSeams";
import { HumanFootRotation } from "../internal/foot-support/HumanFootRotation";
import { prepareHumanFootOffset } from "../internal/jump/prepareHumanFootOffset";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The free foot inherits the actual contact pose at either swing boundary. In
 * the middle of flight, its original goal and toes stay unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Swing boundaries inherit the achieved stance foot, while unconstrained flight retains its incoming goal and toes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls swing seam preparation with an out-of-axis leg goal at both endpoints and the middle share.
 * @evidence contracts/development/testing.md#independent-expectations Forward kinematics supplies an independently adjusted ankle and knee for the boundaries. At the middle, the original point, bend, rotation and toes must retain their identity.
 */
export function test_motions_actions_walk_swing_seams(): void {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const base: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftToes: [-12, 0, 0] },
    limbs: {},
  };
  const resolve = AutoMovieMotionHumanPose.prepareResolve(
    motionActionContext(body, {}),
  );
  const bones = body.poseResolution.prepareBones(["leftFoot", "leftLowerLeg"]);
  const ankle = bones.map(resolve(base))[AutoMovieEngineBoneIndex.leftFoot]!
    .worldPosition;
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: ankle.x, y: ankle.y + 0.04, z: ankle.z + 0.15 },
    bend: { x: ankle.x, y: ankle.y + 0.25, z: ankle.z + 1 },
    rotation: HumanFootRotation(120, 25),
  };
  const plant: IAutoMovieHumanLimbGoal = {
    ...goal,
    planted: true,
    contact: prepareHumanFootOffset(body, "left", "mtp")(),
  };
  const tOff: number = 1;
  const tOn: number = 2;
  function at(seconds: number): IAutoMovieMotionHumanPosture {
    return {
      ...base,
      limbs: { leftLeg: seconds < tOff || seconds >= tOn ? plant : goal },
    };
  }
  const resolved: IAutoMoviePose = resolve(at(tOn));
  const held = bones.map(resolved);
  const actual = held[AutoMovieEngineBoneIndex.leftFoot]!;
  const toe: number =
    resolved.joints.find(({ bone }) => bone === "leftToes")?.flexion ?? 0;
  const prepare = prepareWalkSwingSeams(
    body,
    [{ side: "left", place: 0, off: tOff, on: tOn }],
    { left: [0], right: [] },
    (_side, seconds) => at(seconds),
  );
  TestValidator.predicate(
    "the out-of-axis contact actually adjusts the requested ankle",
    !vclose(actual.worldPosition, goal.point, 1e-3),
  );
  for (const u of [1, 0.5, 0]) {
    const { goal: flight, joints } = prepare(
      "left",
      { off: tOff, on: tOn, place: 0, u },
      goal,
      base.joints,
    );
    if (u === 0.5) {
      TestValidator.predicate(
        "unconstrained flight retains its original inputs",
        flight.point === goal.point &&
          flight.bend === goal.bend &&
          flight.rotation === goal.rotation &&
          joints.leftToes === base.joints.leftToes,
      );
      continue;
    }
    TestValidator.predicate(
      "the boundary carries the achieved ankle, knee, and toes",
      vclose(flight.point, actual.worldPosition, 1e-9) &&
        vclose(
          flight.bend,
          held[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition,
          1e-9,
        ) &&
        nclose(joints.leftToes![0], toe, 1e-9) &&
        vclose(
          AutoMovieEngineQuaternion.rotateVector(flight.rotation!, {
            x: 0,
            y: 0,
            z: 1,
          }),
          AutoMovieEngineQuaternion.rotateVector(actual.worldRotation, {
            x: 0,
            y: 0,
            z: 1,
          }),
          1e-9,
        ),
    );
  }
}

import { AutoMovieCoreBoneIndex, AutoMovieCoreRomTolerance } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareFitHumanFixedWrist } from "./prepareFitHumanFixedWrist";

test("a fixed wrist only accepts a continued fit that replays the full frame without obstruction", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMoviePose = motionActionContext(body, {}).entry.pose;
  const pose: IAutoMoviePose = {
    ...entry,
    joints: entry.joints.filter(({ bone }) => bone !== "rightHand"),
  };
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const goal: IAutoMovieHumanLimbGoal = {
    point: bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
    rotation: bones[AutoMovieCoreBoneIndex.rightHand]!.worldRotation,
    bend: bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition,
  };
  // Flexion about the wrist keeps its position exact and changes the
  // frame at the socket.
  const tilted: IAutoMoviePose = {
    ...pose,
    joints: [
      ...pose.joints,
      body.projection.values("rightHand", 0.06, 0, 0),
    ],
  };
  let count: number = 0;
  const check = prepareFitHumanFixedWrist(body, "right", (base, target, _, __, near) => {
    assert.equal(base, pose);
    assert.equal(target.point, goal.point);
    assert.equal(target.rotation, goal.rotation);
    ++count;
    return {
      success: true,
      value: {
        pose: near === undefined ? tilted : pose,
        seed: { branch: 0, swivel: 0 },
      },
    };
  });
  const fitted = requireMotionValue(check(pose, goal, []));
  assert.ok(fitted.held);
  assert.ok(fitted.degrees <= AutoMovieCoreRomTolerance);
  assert.equal(count, 2);
  const pinned = requireMotionValue(check(pose, { ...goal, bendPlaced: true }, []));
  assert.ok(!pinned.held);
  assert.ok(pinned.degrees > AutoMovieCoreRomTolerance);
  assert.equal(count, 3);
});

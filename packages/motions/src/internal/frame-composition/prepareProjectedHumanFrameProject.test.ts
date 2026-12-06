import type { IAutoMovieJointPose, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareProjectedHumanFrameProject } from "./prepareProjectedHumanFrameProject";

const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.95, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: { leftLowerLeg: [400, 5, -3] },
  limbs: {},
};

test("plants a settled joint's own angles, zero where the posture names none", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  assert.deepEqual(prepareProjectedHumanFrameProject(body, POSTURE, { bone: "leftLowerLeg", settled: true }), {
    bone: "leftLowerLeg",
    flexion: 400,
    abduction: 5,
    twist: -3,
  });
  assert.deepEqual(prepareProjectedHumanFrameProject(body, POSTURE, { bone: "spine", settled: true }), {
    bone: "spine",
    flexion: 0,
    abduction: 0,
    twist: 0,
  });
});

test("clamps an unsettled joint through the body's projection", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const clamped: IAutoMovieJointPose = body.projection.joints.values("leftLowerLeg", 400, 5, -3);
  const planted: IAutoMovieJointPose = prepareProjectedHumanFrameProject(body, POSTURE, {
    bone: "leftLowerLeg",
    settled: false,
  });
  assert.deepEqual(planted, {
    bone: "leftLowerLeg",
    flexion: clamped.flexion ?? 0,
    abduction: clamped.abduction ?? 0,
    twist: clamped.twist ?? 0,
  });
  // A knee cannot flex a whole turn.
  assert.ok(planted.flexion! < 400);
});

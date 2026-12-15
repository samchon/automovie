import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { preparePlaceHumanArm } from "../arm-placement/preparePlaceHumanArm";
import { humanContactFreedomAcross } from "../contact-freedom/humanContactFreedomAcross";
import { armTrajectoryReading as fixture } from "../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import type { IContext } from "./human-arm-trajectory-model/IContext";
import { prepareHumanArmSetup } from "./kinematics/prepareHumanArmSetup";
import { prepareHumanArmTrajectoryContactCircle } from "./prepareHumanArmTrajectoryContactCircle";

test("a tip can change inclination when every axial roll misses the wrist opening", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, []);
  const context: IContext = fixture.context([setup], [[frame]], [0], true);
  const place = preparePlaceHumanArm(setup, false)(frame);
  const pose: number[] = prepareEncodeHumanArm(setup)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const goal: IAutoMovieMotionHumanArmGeometry.IPlaced = place(pose);
  const prior: number[] = [...pose];
  prior[6] = 10;
  // A 10-degree bend moves a 10 cm lever perpendicular to the flexion
  // axis by over 17 mm. Rolling about that lever cannot undo the offset.
  const [axis] = humanContactFreedomAcross(setup.basis(setup.bones.hand, "tip").flexion);
  const contact: IAutoMovieVector3 = AutoMovieCoreVector3.scale(axis, 0.1);
  function tip(at: IAutoMovieMotionHumanArmGeometry.IPlaced): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(at.wrist, AutoMovieCoreQuaternion.rotateVector(at.hand, contact));
  }
  const point: IAutoMovieVector3 = tip(goal);
  assert.ok(AutoMovieCoreVector3.distance(tip(place(prior)), point) > 0.017);
  context.sites[0]![0] = {
    point, contact, disc: 0, rotation: goal.hand,
    freedom: { type: "cone", axis, from: 0, to: 20 },
  };
  const candidates: number[][] = prepareHumanArmTrajectoryContactCircle(
    context, 0, 0, undefined,
    (q) => AutoMovieCoreVector3.distance(place(q).wrist, goal.wrist) < 0.001,
  )(prior);
  assert.ok(candidates.length > 0);
  for (const candidate of candidates) {
    const shown: IAutoMovieMotionHumanArmGeometry.IPlaced = place(candidate);
    assert.ok(AutoMovieCoreVector3.distance(tip(shown), point) < 0.001);
    assert.ok(AutoMovieCoreVector3.distance(shown.wrist, goal.wrist) < 0.001);
  }
});

test("a palm can return from the rim of its band to the requested point on a ball", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  const frame = fixture.frame(setup, 0, []);
  const context = fixture.context([setup], [[frame]], [0], true);
  const place = preparePlaceHumanArm(setup, false)(frame);
  const pose: number[] = prepareEncodeHumanArm(setup)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const goal = place(pose);
  const prior: number[] = [...pose];
  prior[6] = 10;
  const [normal] = humanContactFreedomAcross(setup.basis(setup.bones.hand, "palm").flexion);
  const contact: IAutoMovieVector3 = AutoMovieCoreVector3.scale(normal, 0.08);
  const axis = AutoMovieCoreQuaternion.rotateVector(goal.hand, normal);
  const point = AutoMovieCoreVector3.addScaled(goal.wrist, axis, 0.08);
  const centre = AutoMovieCoreVector3.addScaled(point, axis, 0.1);
  context.sites[0]![0] = {
    point, contact, disc: 0, rotation: goal.hand,
    freedom: { type: "sphere", normal, round: { radius: 0.1, band: 20 } },
  };
  const candidates = prepareHumanArmTrajectoryContactCircle(
    context, 0, 0, undefined,
    (q) => AutoMovieCoreVector3.distance(place(q).wrist, goal.wrist) < 0.001,
  )(prior);
  assert.ok(candidates.length > 0);
  for (const q of candidates) {
    const shown = place(q);
    const palm = AutoMovieCoreVector3.add(shown.wrist, AutoMovieCoreQuaternion.rotateVector(shown.hand, contact));
    assert.ok(Math.abs(AutoMovieCoreVector3.distance(palm, centre) - 0.1) < 0.001);
    assert.ok(AutoMovieCoreVector3.distance(palm, point) < 0.001);
  }
});

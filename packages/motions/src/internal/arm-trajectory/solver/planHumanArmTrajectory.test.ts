import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { armPlannerAuthored } from "../../test/motions/armPlanner/armPlannerAuthored";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IProblem } from "../human-arm-trajectory/IProblem";
import { HUMAN_ARM_COORDINATE_ACCELERATIONS } from "../timing/HUMAN_ARM_COORDINATE_ACCELERATIONS";
import { HUMAN_ARM_COORDINATE_RATES } from "../timing/HUMAN_ARM_COORDINATE_RATES";
import { prepareHumanArmContinuousDuration } from "../timing/prepareHumanArmContinuousDuration";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { planHumanArmTrajectory } from "./planHumanArmTrajectory";
import { prepareAdmittedHumanArmTrajectory } from "./prepareAdmittedHumanArmTrajectory";

test("keeps the wrist cue while smoothing a discretely clear fast approach", async () => {
  const body = await humanFixtureBody("m-average");
  const arm = armPlannerAuthored(body, "right");
  const base = arm.base();
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [10, 25, 0], lower: [70, 0, -20], hand: [0, 0, 0],
  };
  const raised: IAutoMovieMotionHumanArmClearance.IArm = { ...rest, lower: [96, 0, -20] };
  const site = armPlannerAuthored.wristSite(arm, base, raised);
  const duration = 0.4;
  const times = Array.from({ length: 9 }, (_, k) => (duration * k) / 8);
  const problem: IProblem = {
    body, times, bases: times.map(() => base),
    arms: [{ side: "right", rest, sites: times.map((t) => t === duration ? site : undefined) }],
    ratio: (t) => t / duration,
  };
  const laid = prepareAdmittedHumanArmTrajectory(
    problem, [times.map((t) => t === duration ? raised : undefined)], 1, () => 5,
  );
  const result = planHumanArmTrajectory(
    () => problem, times, laid, undefined, true, { flip: false },
  );
  assert.ok(result.success);
  const { state, trajectories } = result.value;
  assert.deepEqual(state.times, times);
  assert.ok(prepareHumanArmContinuousDuration(laid.read.context)(state.x) <= duration);
  const read = trajectories[0]!;
  const place = arm.place(base);
  assert.ok(AutoMovieCoreVector3.distance(place(arm.encode(read(duration))).wrist, site.point) <= site.disc);
  const played = times.map((t) => arm.encode(read(t)));
  assert.ok(laid.read.evaluate([played]).worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE);
  // A bounded continuous rate and acceleration also bound these averages
  // on off-grid intervals, independently of the planner's root solver.
  const dt = duration / 127;
  let previous = read(0).lower[0];
  let speed = 0;
  for (let i = 1; i <= 127; ++i) {
    const angle = read(dt * i).lower[0];
    const current = (angle - previous) / dt;
    assert.ok(Math.abs(current) <= HUMAN_ARM_COORDINATE_RATES[3]!);
    if (i > 1)
      assert.ok(Math.abs(current - speed) <= dt * HUMAN_ARM_COORDINATE_ACCELERATIONS[3]!);
    speed = current;
    previous = angle;
  }
});

test("a short free approach spreads acceleration without moving the cue", async () => {
  const body = await humanFixtureBody("m-average");
  const arm = armPlannerAuthored(body, "right");
  const base = arm.base();
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [10, 25, 0], lower: [70, 0, -20], hand: [0, 0, 0],
  };
  const raised: IAutoMovieMotionHumanArmClearance.IArm = { ...rest, lower: [96, 0, -20] };
  const site = armPlannerAuthored.wristSite(arm, base, raised);
  const duration = 0.33;
  // A minimum-jerk quintic's exact peak exceeds the elbow limit.
  const limit = HUMAN_ARM_COORDINATE_ACCELERATIONS[3]!;
  assert.ok(10 / Math.sqrt(3) * (raised.lower[0] - rest.lower[0]) / duration ** 2 > limit);
  const times = Array.from({ length: 9 }, (_, k) => duration * k / 8);
  const problem: IProblem = {
    body, times, bases: times.map(() => base),
    arms: [{ side: "right", rest, sites: times.map((t) => t === duration ? site : undefined) }],
    ratio: (t) => t / duration,
  };
  const laid = prepareAdmittedHumanArmTrajectory(
    problem, [times.map((t) => t === duration ? raised : undefined)], 1, () => 5,
  );
  const result = planHumanArmTrajectory(
    () => problem, times, laid, undefined, true, { flip: false },
  );
  assert.ok(result.success);
  const play = result.value.trajectories[0]!;
  const wrist = arm.place(base)(arm.encode(play(duration))).wrist;
  assert.ok(AutoMovieCoreVector3.distance(wrist, site.point) <= site.disc);
  const dt = duration / 1024;
  let angle = play(0).lower[0];
  let speed = 0;
  for (let i = 1; i <= 1024; ++i) {
    const next = play(i * dt).lower[0];
    const rate = (next - angle) / dt;
    assert.ok(Math.abs(rate) <= HUMAN_ARM_COORDINATE_RATES[3]!);
    assert.ok(Math.abs(rate - speed) <= limit * dt);
    speed = rate;
    angle = next;
  }
  assert.ok(Math.abs(speed) <= limit * dt);
});

test("a corrected grip still permits pace repair in the free approach", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const arm: ReturnType<typeof armPlannerAuthored> = armPlannerAuthored(body, "right");
  const base: ReturnType<typeof arm.base> = arm.base();
  const rest: IAutoMovieMotionHumanArmClearance.IArm = {
    upper: [10, 25, 0], lower: [70, 0, -20], hand: [0, 0, 0],
  };
  const missed: IAutoMovieMotionHumanArmClearance.IArm = { ...rest, lower: [80, 0, -20] };
  const times: number[] = [0, 0.25, 0.5, 0.75, 1];
  const site: ISite = armPlannerAuthored.wristSite(arm, base, rest);
  const problem: IProblem = {
    body, times, bases: times.map(() => base),
    arms: [{ side: "right", rest, sites: [undefined, undefined, undefined, undefined, site] }],
    ratio: (t: number): number => t,
  };
  // With the wrist already at its cue, the entire excursion is unnecessary.
  const laid: IAdmittedHumanArmTrajectory = prepareAdmittedHumanArmTrajectory(
    problem, [[undefined, undefined, undefined, undefined, missed]], 1, () => 0.04,
  );
  const result: ReturnType<typeof planHumanArmTrajectory> = planHumanArmTrajectory(
    () => problem, times, laid, undefined, true, { flip: false },
  );
  assert.ok(result.success, result.success ? undefined : result.errors[0]?.reason);
  const place: ReturnType<typeof arm.place> = arm.place(base);
  const poses: number[][] = times.map((t: number) => arm.encode(result.value.trajectories[0]!(t)));
  assert.ok(AutoMovieCoreVector3.distance(place(poses.at(-1)!).wrist, site.point) <= site.disc);
  assert.ok(laid.read.evaluate([poses]).worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE);
});

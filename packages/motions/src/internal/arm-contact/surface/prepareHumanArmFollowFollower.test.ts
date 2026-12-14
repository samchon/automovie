import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionActionContext } from "../../test/motions/motionActionContext";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHumanArmFollowFollower } from "./prepareHumanArmFollowFollower";

test("a carry without a separate perceived target needs no feedback grid", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  let reads: number = 0;
  const carry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
    side: "left",
    get perceived(): undefined {
      ++reads;
      return undefined;
    },
    rest: { upper: [0, 0, 0], lower: [30, 0, 0], hand: [0, 0, 0] },
    goal: (): never => { throw new Error("no feedback goal"); },
    weight: (): number => 1,
  };
  const path: IAutoMovieMotionHumanArmTrajectory.Trajectory =
    (t: number): IAutoMovieMotionHumanArmClearance.IArm => ({
      ...carry.rest,
      upper: [10 * t, 0, 0],
    });
  const read: ReturnType<typeof prepareHumanArmFollowFollower> = prepareHumanArmFollowFollower(
    body, carry, { start: 0, ready: 1, relax: 5, end: 6 }, path,
    (): never => { throw new Error("no feedback posture"); },
  );
  for (const t of [6, 5, 0.42, 0, 1, 4.23, 0.42]) {
    const arm: IAutoMovieMotionHumanArmClearance.IArm = read(t);
    const expected: IAutoMovieMotionHumanArmClearance.IArm = path(t);
    for (const joint of ["upper", "lower", "hand"] as const)
      for (const index of [0, 1, 2] as const)
        assert.ok(nclose(arm[joint][index], expected[joint][index], 1e-12));
  }
  assert.equal(reads, 1);
});

test("matching live and perceived goals never sample the planned path during preparation", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const goal: () => IAutoMovieHumanLimbGoal = (): IAutoMovieHumanLimbGoal => ({
    point: { x: 0.2, y: 1, z: 0.4 },
    bend: { x: 0.3, y: 0.8, z: 0 },
  });
  let samples: number = 0;
  const carry: IAutoMovieMotionHumanArmPlanned.IPlanned = {
    side: "left",
    goal,
    perceived: (): IAutoMovieHumanLimbGoal => goal(),
    rest: { upper: [0, 0, 0], lower: [30, 0, 0], hand: [0, 0, 0] },
    weight: (): number => 1,
  };
  const path: IAutoMovieMotionHumanArmTrajectory.Trajectory =
    (): IAutoMovieMotionHumanArmClearance.IArm => {
      ++samples;
      return carry.rest;
    };
  const read: ReturnType<typeof prepareHumanArmFollowFollower> = prepareHumanArmFollowFollower(
    body, carry, { start: 0, ready: 0.1, relax: 0.4, end: 0.5 }, path,
    (): typeof context.entry.posture => context.entry.posture,
  );
  assert.equal(samples, 0);
  assert.equal(read, path);
});

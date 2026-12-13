import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import type { IProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IHumanArmPlannedAtResult } from "./IHumanArmPlannedAtResult";
import { motionHumanArmPlannedProblem } from "./motionHumanArmPlannedProblem";

/** An authored event near the midpoint must not create a microsecond step. */
test("subdivides each authored transport interval without overlaying another clock", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { entry }: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: 0, y: 1, z: 0.3 },
    bend: { x: -0.3, y: 1, z: 0 },
  };
  const arm: IAutoMovieMotionHumanArmPlanned.IPlanned = {
    side: "right",
    rest: prepareHumanArmAnglesAngles("right")(entry.pose),
    goal: (): IAutoMovieHumanLimbGoal => goal,
    weight: (t: number): number => t,
  };
  const event: number = 0.499999;
  const planned: ReturnType<typeof motionHumanArmPlannedProblem> = motionHumanArmPlannedProblem({
    body,
    span: { start: 0, ready: 1, relax: 1, end: 1, knots: [event] },
    carries: [arm],
    at: (): IHumanArmPlannedAtResult => ({ ...entry, goals: [goal] }),
    aimed: (): (() => IAutoMovieHumanLimbGoal) => (): IAutoMovieHumanLimbGoal => goal,
    base: (): IProblem["bases"][number] => ({ pose: entry.pose, others: [] }),
    holding: (): ((t: number) => boolean) => (t: number): boolean => t === 1,
    travel: (): (() => number) => (): number => 1,
    spacing: 0.5,
  });
  const times: number[] = planned.waypoints();
  assert.equal(times.length, 4);
  assert.equal(times[0], 0);
  assert.equal(times[1], event);
  assert.equal(times[3], 1);
  // The second interval is just longer than half a second. Its
  // midpoint is the only additional station needed for uniform spacing.
  assert.ok(Math.abs(times[2]! - 0.7499995) <= Number.EPSILON);
});

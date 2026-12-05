import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGait,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { humanGaitMarch } from "./humanGaitMarch";

test("keeps the prescribed quick-time cadence across independently seeded marches", async () => {
  const body = await humanFixtureBody("m-average");
  const first = march(body, "quick-a");
  const second = march(body, "quick-b");
  const times = strikes(first);
  assert.ok(times.length >= 3);
  for (let i = 1; i < times.length; ++i) {
    // Quick-time drill prescribes 120 steps per minute.
    assert.ok(Math.abs(times[i]! - times[i - 1]! - 0.5) < 1e-9);
  }
  assert.deepEqual(strikes(second), times);
  assert.equal(second.end, first.end);
  assert.deepEqual(second.posture(second.end).root, first.posture(first.end).root);
});

test("reads the same march root across repeated and reverse seeks", async () => {
  const body = await humanFixtureBody("m-average");
  const first = march(body, "quick-a");
  const replay = march(body, "quick-a");
  const early = replay.posture(replay.end * 0.25).root;
  const middle = replay.posture(replay.end * 0.5).root;
  const late = replay.posture(replay.end * 0.75).root;
  assert.deepEqual(
    [0.75, 0.25, 0.5, 0.25].map((share) => first.posture(first.end * share).root),
    [late, early, middle, early],
  );
});

function march(body: IAutoMovieMotionHumanBody, seed: string): IAutoMovieMotionHumanActionPlan {
  const params: IAutoMovieMotionHumanGait.IMarch = { to: { x: 0, y: 0, z: 3.048 } };
  return humanGaitMarch.plan(motionActionContext(body, params, { seed }));
}

function strikes(plan: IAutoMovieMotionHumanActionPlan): number[] {
  return plan.events
    .filter(({ name }) => /HeelStrike\d+$/.test(name))
    .map(({ time }) => time)
    .sort((a, b) => a - b);
}

import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGait,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanGaitMarch } from "./HumanGait";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

/**
 * A called march keeps its drill count across independent take seeds.
 *
 * Scenarios:
 *
 * 1. The US Army quick-time march follows the prescribed 120 steps a minute: each
 *    pair of consecutive heel strikes is separated by half a second.
 * 2. Another seed leaves the strike times, total duration and destination
 *    unchanged. The equal-seed replay gives the same result under shuffled root
 *    reads.
 */
export async function test_motions_authoring_step_called_gait(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanGait.IMarch = {
    to: { x: 0, y: 0, z: 3.048 },
  };
  const first: IAutoMovieMotionHumanActionPlan = march("quick-a");
  const second: IAutoMovieMotionHumanActionPlan = march("quick-b");
  const firstStrikes: number[] = strikes(first);
  const secondStrikes: number[] = strikes(second);
  assert.ok(
    firstStrikes.length >= 3 &&
    firstStrikes
        .slice(1)
        .every((second: number, i: number): boolean => nclose(second - firstStrikes[i]!, 0.5, 1e-9)),
    "the drill's half-second intervals",
  );
  assert.ok(
    firstStrikes.length === secondStrikes.length &&
    firstStrikes.every((second: number, i: number): boolean => nclose(second, secondStrikes[i]!, 1e-9)) &&
    nclose(first.end, second.end, 1e-9) &&
    vclose(first.posture(first.end).root, second.posture(second.end).root, 1e-9),
    "seed does not move the called strikes or final root",
  );
  const replay: IAutoMovieMotionHumanActionPlan = march("quick-a");
  assert.ok(
    [0.75, 0.25, 0.5, 0.25].every((share: number): boolean => vclose(first.posture(first.end * share).root, replay.posture(replay.end * share).root, 1e-9)),
    "a shuffled read does not shift the gait",
  );

  function march(seed: string): IAutoMovieMotionHumanActionPlan {
    return humanGaitMarch.plan(motionActionContext(body, params, { seed }));
  }
}

function strikes(plan: IAutoMovieMotionHumanActionPlan): number[] {
  return plan.events
    .filter((event: IAutoMovieMotionEvent): boolean =>
      /HeelStrike\d+$/.test(event.name),
    )
    .map((event: IAutoMovieMotionEvent): number => event.time)
    .sort((a: number, b: number): number => a - b);
}

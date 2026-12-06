import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanStrike,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A fighter takes an orthodox guard and steps through the public chain: an
 * m-average performer at the origin facing +Z stands 0.3 s, guards 1 s, steps
 * forward and then left.
 *
 * Scenarios:
 *
 * 1. The guard and both steps play as segments, in that order.
 * 2. The take passes the take verdicts.
 */
export async function test_motions_striking_guard_step(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "guard-step",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.3, sway: 0 } })
        .play({ name: "guard", template: AutoMovieMotionHumanStrike.guard, params: { stance: "orthodox", duration: 1 } })
        .play({ name: "step", template: AutoMovieMotionHumanStrike.step, params: { direction: "forward" } })
        .play({ name: "step", template: AutoMovieMotionHumanStrike.step, params: { direction: "left" } }).node,
    });

  // 1. The order.
  const names: string[] = take
    .segments("a")
    .map((segment: IAutoMovieMotionHumanSegment): string => segment.name)
    .filter((name: string): boolean => name === "guard" || name === "step");
  TestValidator.equals("guard, then two steps", names, [
    "guard",
    "step",
    "step",
  ]);

  // 2. The verdicts.
  assertTakeClean("guard and step", take);
}

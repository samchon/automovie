import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLook,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A look passes the take verdicts, and an uncued look outside the attended
 * field is refused beside its cued twin.
 *
 * Scenarios, a performer at the origin facing +Z standing 0.3 s and then
 * looking at a world point:
 *
 * 1. A point 0.6 m right of the heading and 2 m ahead (17 degrees off it) is
 *    looked at, and the take passes the verdicts on an m-average body.
 * 2. A point behind the performer (180 degrees off the heading) is refused on
 *    `yaw` beyond the attended field without a cue, and admitted with
 *    `cue: "seen"`.
 */
export async function test_motions_everyday_look_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const perform = (
    params: IAutoMovieMotionHumanLook.IParams,
  ): AutoMovieMotionHumanPerformance =>
    new AutoMovieMotionHumanPerformance({
      seed: "look-take",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3 },
        })
        .play({ name: "look", template: AutoMovieMotionHumanEveryday.look, params }).node,
    });

  assertTakeClean(
    "m-average look ahead",
    perform({
      target: { kind: "point", at: { x: -0.6, y: 1.6, z: 2 }, frame: "world" },
    }),
  );

  const behind: IAutoMovieMotionHumanLook.IParams["target"] = {
    kind: "point",
    at: { x: 0, y: 1.6, z: -2 },
    frame: "world",
  };
  let refused: AutoMovieMotionHumanRefusal | undefined;
  try {
    perform({ target: behind });
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refused = error;
  }
  TestValidator.predicate(
    "uncued look behind exceeds the admitted yaw range",
    refused?.kind === "parameter" &&
      refused.axis === "yaw" &&
      refused.feasible?.kind === "range" &&
      refused.feasible.minimum === -60 &&
      refused.feasible.maximum === 60,
  );
  assertTakeClean(
    "m-average cued look behind",
    perform({ target: behind, cue: "seen" }),
  );
}

import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Lying down and getting up through the public chain: an m-average performer
 * at the origin facing +Z stands 0.3 s, lies down supine and gets up.
 *
 * Scenarios:
 *
 * 1. `lieDown` and then `getUp` each play as a segment, in that order.
 * 2. The take passes the take verdicts.
 */
export async function test_motions_floor_lie_down_get_up(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "lie-down-get-up",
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
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.3, sway: 0 },
        })
        .play({
          name: "lieDown",
          template: AutoMovieMotionHumanFloor.lieDown,
          params: { kind: "supine" },
        })
        .play({ name: "getUp", template: AutoMovieMotionHumanFloor.getUp, params: {} })
        .node,
    });

  // 1. The order.
  const names: string[] = take
    .segments("a")
    .map((segment: IAutoMovieMotionHumanSegment): string => segment.name)
    .filter((name: string): boolean => name === "lieDown" || name === "getUp");
  TestValidator.equals("lie down, then get up", names, ["lieDown", "getUp"]);

  // 2. The verdicts.
  const report: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(take, 24, {
      start: 0.2,
      end: take.end,
    });
  TestValidator.predicate(
    `lie down and get up pass the take verdicts: ${AutoMovieMotionHumanVerdicts.describe(report)}`,
    report.clean,
  );
}

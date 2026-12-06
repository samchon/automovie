import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanLocomotion,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Audit the public turns over their complete displayed takes.
 *
 * Scenarios:
 *
 * 1. From a planted stand, wait, turn toward a point to the left, and hold.
 * 2. Walk out and return to the original site through a 180-degree reversal.
 */
export async function test_motions_locomotion_template_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  audit<AutoMovieMotionHumanLocomotion.ITurnInPlace>("turn in place", {
    name: "walk",
    template: AutoMovieMotionHumanLocomotion.turnInPlace,
    params: {
      facing: {
        type: "world",
        transform: {
          position: { x: 3, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      wait: 0.4,
      seconds: 5,
      hold: 0.4,
    },
  });
  audit<AutoMovieMotionHumanLocomotion.ITravel>("180-degree route reversal", {
    name: "walk",
    template: AutoMovieMotionHumanLocomotion.travel,
    params: {
      mode: "walk",
      path: [{ x: 0, y: 0, z: 2 }, origin],
      wait: 0.4,
      seconds: 10,
      hold: 0.4,
    },
  });

  /** Play the supplied template directly from a planted standing entry. */
  function audit<P extends object>(
    label: string,
    playing: IAutoMovieMotionHumanPlaying<P>,
  ): void {
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "step locomote",
        performers: [
          {
            subject: "walker",
            body,
            at: origin,
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        composition: AutoMovieMotionHumanChain.subject("walker").play(playing)
          .node,
      });
    assertTakeClean(label, take);
  }
}

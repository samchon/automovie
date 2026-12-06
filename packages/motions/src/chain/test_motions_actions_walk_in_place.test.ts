import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A walk to where the feet already stand, to the film's site bound, turns in
 * place to its facing the short way.
 *
 * Scenarios:
 *
 * 1. Turned to 90 degrees where it stands and then asked to the same point
 *    facing 180, a trained performer's heading rises from 90 to 180 and never
 *    leaves them by more than 10 degrees: the feet closed up a few millimetres
 *    off the point, which is no way to set off along.
 * 2. Its feet's middle stays within the site bound of where it stood.
 *
 * @evidence contracts/development/common.md#meaningful-documentation A walk to the current site takes the short turn and keeps its foot midpoint within the site bound.
 * @evidence contracts/development/testing.md#behavioral-verification Plays walks with successive destination headings and samples the displayed pelvis and both ankles.
 * @evidence contracts/development/testing.md#independent-expectations The authored 90- and 180-degree headings fix the short arc, and the initial displayed foot midpoint fixes the site.
 */
export async function test_motions_actions_walk_in_place(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const to = { x: 0, y: 0, z: 0.65 };
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk in place",
      performers: [
        {
          subject: "w0",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("w0")
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to },
        })
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to, face: 90 },
          anchor: "quarter",
        })
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: { to, face: 180 },
          anchor: "reverse",
        }).node,
    });
  const readBones = performance.bones("w0");
  const reverse = performance
    .segments("w0")
    .find((segment) => segment.id === "reverse")!;
  let least: number = Infinity;
  let most: number = -Infinity;
  for (let k: number = 0; k <= 100; ++k) {
    const seconds: number = reverse.offset + (reverse.motion.end * k) / 100;
    const hips: IAutoMovieResolvedBone =
      readBones(seconds)[AutoMovieEngineBoneIndex.hips]!;
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hips.worldRotation,
      { x: 0, y: 0, z: 1 },
    );
    const signed: number = AutoMovieEngineMath.degrees(
      Math.atan2(forward.x, forward.z),
    );
    // Use the alias nearest the middle of the requested 90-to-180 turn.
    const yaw: number = 135 + AutoMovieEngineMath.shortestDegrees(signed - 135);
    least = Math.min(least, yaw);
    most = Math.max(most, yaw);
  }
  TestValidator.predicate(
    `the heading goes from 90 to 180 the short way (${least} to ${most})`,
    least >= 80 && most <= 190 && most >= 179.999,
  );
  const middle = (seconds: number): { x: number; z: number } => {
    const bones = readBones(seconds);
    const left = bones[AutoMovieEngineBoneIndex["leftFoot"]]!.worldPosition;
    const right = bones[AutoMovieEngineBoneIndex["rightFoot"]]!.worldPosition;
    return { x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 };
  };
  const stood = middle(reverse.offset);
  const ended = middle(performance.end);
  const off: number = Math.hypot(ended.x - stood.x, ended.z - stood.z);
  TestValidator.predicate(
    `the feet's middle stays where it stood (${off} m)`,
    off <= AutoMovieEngineFilmTolerance.SITE,
  );
}

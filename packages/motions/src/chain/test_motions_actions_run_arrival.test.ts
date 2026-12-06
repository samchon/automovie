import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSegment,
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
 * A run arrives without jumping its feet and squares up to its facing only
 * once it has stopped.
 *
 * A sprint's closing stance lands heel first and rolls flat over a walking
 * stance's heel rocker (`walkFootStance.landing`), and its stance pitch is
 * knotted at that rocker's end (`walkStepFoot.rockers`): read through it, a
 * pitch carried past the hand-over sank the ankle 37 mm in a millisecond. A
 * run facing off its way at the arrival lands along its way, because a pelvis
 * turned off a run's line crosses the landing leg over the trailing one, and
 * takes the turn in place (`walkSteps`).
 *
 * The body is the stored average man, standing at the origin facing +Z.
 *
 * Scenarios:
 *
 * 1. A 6 m sprint: through each foot's closing stance, from its last heel
 *    strike to the end, its displayed ankle moves at most 3 mm a millisecond (a
 *    foot rolling flat and planted, never a step).
 * 2. A 5 m run that ends facing +X (90 degrees off its way): while the pelvis
 *    moves faster than 1 m/s it faces within 8 degrees of its way, and it ends
 *    facing +X within a degree, standing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the planted closing stance of a sprint and a run's arrival turn taken in place after it stops.
 * @evidence contracts/development/testing.md#behavioral-verification Plans a sprint and a turning run through the public chain and reads the displayed ankles, the pelvis's heading and its speed.
 * @evidence contracts/development/testing.md#independent-expectations A foot set down at rest and planted moves under a few millimetres a millisecond; a pelvis on its line faces the way it moves, and the requested facing fixes the final heading.
 */
export async function test_motions_actions_run_arrival(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function perform(
    chain: AutoMovieMotionHumanChain,
  ): AutoMovieMotionHumanPerformance {
    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: "run-arrival",
      props: [],
      performers: [
        {
          subject: "runner",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: chain.node,
    };
    return new AutoMovieMotionHumanPerformance(input);
  }

  // 1. The sprint's arrival.
  const sprint: AutoMovieMotionHumanPerformance = perform(
    AutoMovieMotionHumanChain.subject("runner").play({
      name: "run",
      template: AutoMovieMotionHumanGait.run,
      params: {
        to: { x: 0, y: 0, z: 6 },
        pace: "sprint",
      },
    }),
  );
  const run: IAutoMovieMotionHumanSegment = sprint.segments("runner")[0]!;
  const end: number = run.end;
  const bones = sprint.bones("runner");
  let step: number = 0;
  for (const side of ["left", "right"] as const) {
    // The foot's closing stance, from its own last heel strike.
    const from: number = Math.max(
      ...run.motion.events
        .filter((e: IAutoMovieMotionEvent): boolean =>
          e.name.startsWith(`${side}HeelStrike`),
        )
        .map(
          (e: IAutoMovieMotionEvent): number =>
            run.offset + e.time,
        ),
    );
    const bone: AutoMovieHumanoidBone = `${side}Foot`;
    let before: IAutoMovieVector3 =
      bones(from)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
    for (let t: number = from + READ; t <= end; t += READ) {
      const now: IAutoMovieVector3 =
        bones(t)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      step = Math.max(
        step,
        Math.hypot(now.x - before.x, now.y - before.y, now.z - before.z),
      );
      before = now;
    }
  }
  TestValidator.predicate(
    "the sprint's closing feet never jump",
    step <= 0.003,
  );

  // 2. The arrival turn.
  const turning: AutoMovieMotionHumanPerformance = perform(
    AutoMovieMotionHumanChain.subject("runner").play({
      name: "run",
      template: AutoMovieMotionHumanGait.run,
      params: {
        to: { x: 0, y: 0, z: 5 },
        pace: "run",
        face: 90,
      },
    }),
  );
  const segment: IAutoMovieMotionHumanSegment = turning.segments("runner")[0]!;
  const last: number = segment.end;
  const posture = turning.posture("runner");
  let off: number = 0;
  for (let t: number = segment.entryTime; t < last; t += 0.02) {
    const a: IAutoMovieVector3 = posture(t).root;
    const b: IAutoMovieVector3 = posture(t + 0.01).root;
    if (Math.hypot(b.x - a.x, b.z - a.z) / 0.01 <= 1) continue;
    off = Math.max(off, Math.abs(posture(t).yaw));
  }
  TestValidator.predicate("at speed the pelvis faces its way", off <= 8);
  TestValidator.predicate(
    "it stops facing +X",
    Math.abs(posture(last).yaw - 90) <= 1,
  );
}

/** The step a planted foot's jump is read at, seconds: a millisecond. */
const READ: number = 0.001;

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRandom,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanJointTrack } from "../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A whole-film breath holds through the final displayed pose of a stationary
 * stand. An independent scheduled head angle keeps its half-open window.
 *
 * Scenarios:
 *
 * 1. A film ending at the top of an inhale retains its chest flexion and
 *    distal finger joint position at the exact end.
 * 2. A zero-fade head layer starts exactly at the midpoint of the inhale and
 *    drops at the exact endpoint it shares with the breath.
 * 3. Reading the boundaries out of order leaves the terminal display unchanged.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The stand is fixed. The two layers share an endpoint and have distinct endpoint behavior, observable in clinical joint angles and the displayed finger position.
 * @evidence contracts/development/testing.md#behavioral-verification Builds one in-memory performance with one standing subject, the authored breath, and a constant head joint track. Its pose and world bone readers expose the exact boundaries and the terminal replay.
 * @evidence contracts/development/testing.md#independent-expectations The seeded cycle at 30 breaths per minute has a two-second period, with the inhale crest 0.84 s after the preceding trough. It changes chest flexion by at least 1.5 degrees. The scheduled head track adds ten degrees on its window. A microsecond at the stopped crest leaves each finger coordinate within one micrometre.
 */
export async function test_motions_perform_layers_terminal(): Promise<void> {
  const seed: string = "whole-film-breath-terminal";
  const subject: string = "actor";
  const phase: number = AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(
      seed,
      subject,
      "layer:breath",
      "0",
      "breath.phase",
    ),
  ).float(0);
  // At 30 breaths per minute cycle one starts at 2 * (1 - phase).
  const exhaled: number = 2 * (1 - phase);
  const start: number = exhaled + 0.42;
  const end: number = exhaled + 0.84;
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const head: IAutoMovieMotionHumanLayer = {
    name: "head-pose",
    channels: ["head"],
    prepare: (
      _context: IAutoMovieMotionHumanLayer.IContext,
      window: IAutoMovieMotionHumanLayer.IWindow,
    ): IAutoMovieMotionHumanPreparedPart =>
      prepareHumanPart({
        tracks: [
          prepareHumanJointTrack({
            ...window,
            bone: "head",
            blend: "add",
            angles: [
              {
                type: "stop",
                time: window.start,
                value: { x: 10, y: 0, z: 0 },
              },
            ],
          }),
        ],
      }),
  };
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [
        {
          subject,
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject(subject).play({
        name: "stand",
        params: {},
        template(
          context: IAutoMovieMotionHumanActionContext,
        ): IAutoMovieMotionHumanPrepared {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "held", length: end, fixed: true, event: false }],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: AutoMovieMotionHumanBase.entered(context, { phases }),
            parts: [],
          });
        },
      }).node,
      layers: {
        [subject]: [
          {
            type: "wholeFilm",
            layer: AutoMovieMotionHumanSecondary.breath({ rate: 30 }),
          },
          { type: "value", layer: head, start, end, fade: 0 },
        ],
      },
    });
  const read: (t: number) => IAutoMoviePose = take.pose(subject);
  const bones: (t: number) => IAutoMovieResolvedBones = take.bones(subject);
  function flexion(bone: AutoMovieHumanoidBone, time: number): number {
    return read(time).joints.find((joint) => joint.bone === bone)?.flexion ?? 0;
  }
  function distalPoint(time: number): IAutoMovieVector3 {
    return bones(
      time,
    )[AutoMovieEngineBoneIndex.leftMiddleDistal]!.worldPosition;
  }

  const tolerance: number = 1e-6;
  const beforeEnd: number = end - 1e-6;
  const terminal: IAutoMovieVector3 = distalPoint(take.end);
  const chest: number = flexion("chest", take.end);
  TestValidator.predicate(
    "the final frame includes the inhale crest",
    flexion("chest", exhaled) - chest >= 1.5 - tolerance &&
      nclose(chest, flexion("chest", beforeEnd), tolerance) &&
      vclose(terminal, distalPoint(beforeEnd), tolerance),
  );
  const headBefore: number = flexion("head", start - 1e-6);
  TestValidator.predicate(
    "the scheduled head track owns only its half-open window",
    nclose(flexion("head", start), headBefore + 10, tolerance) &&
      nclose(flexion("head", beforeEnd), headBefore + 10, tolerance) &&
      nclose(flexion("head", take.end), headBefore, tolerance),
  );
  TestValidator.predicate(
    "the final finger position is the same after a backward seek",
    vclose(distalPoint(take.end), terminal, tolerance),
  );
}

import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "../index";
import { findChannelJumps } from "../internal/test/motions/findChannelJumps";
import { M_AVERAGE } from "../internal/test/people/M_AVERAGE";

function performer(subject: string): IAutoMovieMotionHumanPerformer {
  const body: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(M_AVERAGE.params, {
      id: subject,
      mass: M_AVERAGE.mass,
    });
  return {
    subject,
    body: AutoMovieMotionHumanBody.create(
      body.skeleton,
      body.profile,
      body.anthropometry,
    ),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
}

/** Each joint's flexion, abduction and twist in degrees, by bone. */
function joints(pose: IAutoMoviePose): Record<string, IAutoMovieJointPose> {
  const out: Record<string, IAutoMovieJointPose> = {};
  for (const joint of pose.joints) out[joint.bone] = joint;
  return out;
}

/** The largest change of one joint's three angles, degrees. */
function turned(a: IAutoMovieJointPose | undefined, b: IAutoMovieJointPose | undefined): number {
  const read = (joint: IAutoMovieJointPose | undefined): readonly number[] => [
    joint?.flexion ?? 0,
    joint?.abduction ?? 0,
    joint?.twist ?? 0,
  ];
  const [x, y] = [read(a), read(b)];
  return Math.max(...x.map((value: number, i: number): number => Math.abs(value - y[i]!)));
}

test("a film cut at half a stand walks on and passes the shipped verdicts", (): void => {
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "film-cut",
    performers: [performer("a")],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 1 },
        anchor: "wait",
      })
      .until({ type: "share", ratio: 0.5 })
      .play({
        name: "walk",
        template: AutoMovieMotionHumanGait.walk,
        params: { to: { x: 0, y: 0, z: 0.5 } },
        anchor: "close",
      })
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 1.5 },
        anchor: "ready",
      }).node,
  };
  const playback: IAutoMovieMotionHumanPlayback = AutoMovieMotionCompiler.film(input);
  assert.deepEqual(playback.errors, []);
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    input,
    playback,
  );
  const [wait, close, ready]: readonly IAutoMovieMotionHumanSegment[] =
    take.segments("a");
  assert.ok(wait && close && ready);
  // The cut ends the first stand at half its one-second hold, and the walk
  // enters on the same film second.
  assert.ok(Math.abs(wait.end - wait.entryTime - 0.5) < 1e-9);
  assert.ok(Math.abs(close.entryTime - wait.end) < 1e-9);
  assert.ok(Math.abs(ready.entryTime - close.end) < 1e-9);
  // A playback only reads: one second gives one pose in any order.
  const pose = take.pose("a");
  const seconds: number[] = [];
  for (let i: number = 0; i / 30 < take.end; ++i) seconds.push(i / 30);
  seconds.push(take.end);
  const forward: string[] = seconds.map((t: number): string => JSON.stringify(pose(t)));
  const reverse: string[] = [...seconds]
    .reverse()
    .map((t: number): string => JSON.stringify(pose(t)))
    .reverse();
  assert.deepEqual(reverse, forward);
  const report: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(take, 24, { start: 0, end: take.end });
  assert.ok(report.clean, AutoMovieMotionHumanVerdicts.describe(report));
});

test("a short walk from a settled stand passes the shipped verdicts", (): void => {
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "film-cut",
    performers: [performer("a")],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 0.5 } },
    }).node,
  };
  const playback: IAutoMovieMotionHumanPlayback = AutoMovieMotionCompiler.film(input);
  assert.deepEqual(playback.errors, []);
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    input,
    playback,
  );
  const report: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(take, 24, { start: 0, end: take.end });
  assert.ok(report.clean, AutoMovieMotionHumanVerdicts.describe(report));
});

test("a compiled walk turns every joint without a jump", (): void => {
  const take = AutoMovieMotionHumanPerformance.prepare({
    seed: "sdk-human-export",
    performers: [performer("walker")],
    composition: AutoMovieMotionHumanChain.subject("walker").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 2 } },
    }).node,
  });
  if (!take.success) assert.fail(JSON.stringify(take.errors));
  const pose: (t: number) => IAutoMoviePose = take.value.pose("walker");
  const found = findChannelJumps(
    0,
    take.value.end,
    Math.ceil(take.value.end * 240),
    (t: number) => joints(pose(t)),
    turned,
    AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE,
  );
  assert.deepEqual(found, [], JSON.stringify({ end: take.value.end, found }));
});

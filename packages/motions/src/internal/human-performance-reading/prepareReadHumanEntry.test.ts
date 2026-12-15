import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanRig } from "../body-kinematics/humanRig";
import { preparedPostureTrack } from "../test/motions/preparedPostureTrack";
import { standingPerformanceState } from "../test/motions/standingPerformanceState";
import { prepareReadHumanEntry } from "./prepareReadHumanEntry";

test("an arm-only overlay cannot replace the root shown at the next entry", async () => {
  const { state } = await standingPerformanceState();
  const actor = state.people[0]!;
  const prior = actor.segments[0]!;
  const arm = preparedPostureTrack(0, 1, ["rightArm"]);
  const read = prepareReadHumanEntry(actor, {
    ...prior,
    motion: {
      ...prior.motion,
      tracks: [...prior.motion.tracks, {
        ...arm,
        channels: ["rightArm"],
        read: () => ({ ...actor.initial, root: { x: 10, y: 0, z: 0 } }),
      }],
    },
  });
  for (const t of [1, 0.999, 1.001, 1]) {
    const entry = read(t);
    assert.ok(Math.abs(entry.posture.root.x - entry.pose.root!.translation.x) < 1e-9);
  }
});

test("a cut shares one joint codec between shown and continued entry reads", async (): Promise<void> => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const original: IAutoMovieMotionHumanBody = actor.performer.body;
  let reads: number = 0;
  const body: IAutoMovieMotionHumanBody = {
    ...original,
    skeleton: {
      id: original.skeleton.id,
      get bones(): IAutoMovieBone[] {
        ++reads;
        return original.skeleton.bones;
      },
    },
  };
  AutoMovieCoreKinematics.preparePoseJointCodec(humanRig(body));
  const oneCodec: number = reads;
  assert.ok(oneCodec > 0);
  reads = 0;
  const read: ReturnType<typeof prepareReadHumanEntry> = prepareReadHumanEntry(
    { ...actor, performer: { ...actor.performer, body } },
    actor.segments[0]!,
  );
  assert.equal(reads, oneCodec);
  for (const time of [1, 0.5, 0.75, 1]) {
    const shown: IAutoMovieMotionHumanEntryState = read(time);
    const continued: IAutoMovieMotionHumanEntryState = read(time, 0.25);
    assert.equal(shown.time, time);
    assert.equal(continued.time, time);
    assert.ok(shown.feet.left.planted && shown.feet.right.planted);
    assert.ok(continued.feet.left.planted && continued.feet.right.planted);
  }
  assert.equal(reads, oneCodec);
});

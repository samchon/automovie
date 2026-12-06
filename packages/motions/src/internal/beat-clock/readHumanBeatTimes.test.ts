import type { IAutoMovieMotionHumanActionContext, IAutoMovieScheduleCue } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanBeatTimes } from "./readHumanBeatTimes";

/** A drum track's film cues: beats before, at and after the action's start at 2 s. */
const DRUM: readonly IAutoMovieScheduleCue[] = [
  { name: "beat", time: 1.5 },
  { name: "beat", time: 2 },
  { name: "clap", time: 2.25 },
  { name: "beat", time: 2.5 },
  { name: "beat", time: 3.25 },
];

let context: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { offset: 2 },
  );
  context = {
    ...entry,
    cue: (track: string): readonly IAutoMovieScheduleCue[] => (track === "drum" ? DRUM : []),
  };
});

function refuses(kind: string, axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === kind && error.axis === axis;
}

test("spaces tempo beats one period apart from their offset", () => {
  // 120 bpm: 0.5 s apart.
  assert.deepEqual(readHumanBeatTimes(context, { type: "tempo", bpm: 120, offset: 0.25 }, 3), [
    0.25, 0.75, 1.25,
  ]);
  assert.deepEqual(readHumanBeatTimes(context, { type: "tempo", bpm: 60 }, 2), [0, 1]);
  assert.throws(
    (): unknown => readHumanBeatTimes(context, { type: "tempo", bpm: 0 }, 2),
    refuses("parameter", "source.bpm"),
  );
});

test("reads a track's named cues from the action's start, in action seconds", () => {
  assert.deepEqual(readHumanBeatTimes(context, { type: "cues", entity: "drum" }, 3), [0, 0.5, 1.25]);
  assert.deepEqual(readHumanBeatTimes(context, { type: "cues", entity: "drum", event: "clap" }, 1), [0.25]);
});

test("keeps a cue within a nanosecond before the start, at 0, and drops an earlier one", () => {
  const jittered: IAutoMovieMotionHumanActionContext = {
    ...context,
    cue: (): readonly IAutoMovieScheduleCue[] => [
      { name: "beat", time: 2 - 2e-9 },
      { name: "beat", time: 2 - 0.5e-9 },
      { name: "beat", time: 2.5 },
    ],
  };
  assert.deepEqual(readHumanBeatTimes(jittered, { type: "cues", entity: "drum" }, 2), [0, 0.5]);
});

test("spreads the inner cues evenly between the first and last when regularized", () => {
  assert.deepEqual(
    readHumanBeatTimes(context, { type: "cues", entity: "drum", mode: "regularized" }, 3),
    [0, 0.625, 1.25],
  );
});

test("refuses a track with no cue from the start, then a count beyond its cues", () => {
  assert.throws(
    (): unknown => readHumanBeatTimes(context, { type: "cues", entity: "bass" }, 1),
    refuses("participant", "source.entity"),
  );
  assert.throws(
    (): unknown => readHumanBeatTimes(context, { type: "cues", entity: "drum" }, 4),
    refuses("parameter", "count"),
  );
});

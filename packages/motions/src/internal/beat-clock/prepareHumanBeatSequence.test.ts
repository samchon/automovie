import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBeatSequence } from "./prepareHumanBeatSequence";

/** Drum cues: pulses 0.5, 1, 1.75 and 2.5 s after the action's start at 10 s. */
const DRUM: readonly IAutoMovieScheduleCue[] = [
  { name: "noise", time: 10.125 },
  { name: "pulse", time: 10.5 },
  { name: "pulse", time: 11 },
  { name: "pulse", time: 11.75 },
  { name: "pulse", time: 12.5 },
];

const SOURCE = {
  type: "cues",
  entity: "drums",
  event: "pulse",
} as const satisfies IAutoMovieMotionHumanPhases.IBeatSource;

let context: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { offset: 10 },
  );
  context = {
    ...entry,
    tempo: 2,
    cue: (track: string): readonly IAutoMovieScheduleCue[] =>
      track === "drums" ? DRUM : [],
  };
});

test("pins each lift a lead share of its interval before its beat, despite the action tempo", () => {
  const prepared = prepareHumanBeatSequence(context, {
    source: SOURCE,
    bpm: 120,
    count: 3,
    lead: 0.5,
    finish: "settled",
  });
  assert.deepEqual(prepared.windows, [
    { leave: "lift1", time: "beat1" },
    { leave: "lift2", time: "beat2" },
    { leave: "lift3", time: "beat3" },
  ]);
  // Beats at 0.5, 1 and 1.75 s. The first lift leaves half the first beat's
  // time early; each later one half the interval before it.
  assert.deepEqual(
    prepared.windows.flatMap(({ leave, time }) => [
      prepared.phases.time(leave),
      prepared.phases.time(time),
    ]),
    [0.25, 0.5, 0.75, 1, 1.375, 1.75],
  );
  // The last beat is renamed and held one more measured interval.
  assert.equal(prepared.phases.time("settled"), 1.75);
  assert.equal(prepared.phases.end, 2.5);
});

test("holds a lone beat for one nominal period and refuses a lead outside [0, 1]", () => {
  const tempo = prepareHumanBeatSequence(context, { bpm: 120, count: 1, lead: 0.5 });
  // At 120 bpm the default source's first beat lies one period, 0.5 s, in.
  assert.equal(tempo.phases.time("lift1"), 0.25);
  assert.equal(tempo.phases.time("beat1"), 0.5);
  assert.equal(tempo.phases.end, 1);
  assert.throws(
    () => prepareHumanBeatSequence(context, { bpm: 120, count: 1, lead: 1.5 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "lead",
  );
});

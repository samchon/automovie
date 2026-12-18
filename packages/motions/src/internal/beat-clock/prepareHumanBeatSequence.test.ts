import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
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
beforeAll(async (): Promise<void> => {
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { offset: 10 },
  );
  context = {
    ...entry,
    tempo: 2,
    cue: (track: string) => ({ success: true, value: track === "drums" ? DRUM : [] }),
  };
});

test("pins each lift a lead share of its interval before its beat, despite the action tempo", () => {
  const prepared = requireMotionValue(prepareHumanBeatSequence(context, {
    source: SOURCE,
    bpm: 120,
    count: 3,
    lead: 0.5,
    finish: "settled",
  }));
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

test("refuses more beats than the track gives and keeps the sequence over those it gives", () => {
  const short = prepareHumanBeatSequence(context, {
    source: SOURCE,
    bpm: 120,
    count: 5,
    lead: 0.5,
  });
  assert.equal(short.success, false);
  assert.equal(readMotionFinding(short).kind, "parameter");
  // The drum gives four pulses, so four windows are kept on the same seconds.
  const kept = short.value;
  assert.ok(kept !== null);
  assert.deepEqual(kept.windows.map(({ time }) => time), ["beat1", "beat2", "beat3", "beat4"]);
  assert.deepEqual(
    kept.windows.map(({ time }) => kept.phases.time(time)),
    [0.5, 1, 1.75, 2.5],
  );
  const silent = prepareHumanBeatSequence(context, {
    source: { ...SOURCE, event: "absent" },
    bpm: 120,
    count: 2,
    lead: 0.5,
  });
  assert.equal(silent.value, null);
  assert.equal(readMotionFinding(silent).kind, "participant");
});

test("holds a lone beat for one nominal period and refuses a lead outside [0, 1]", () => {
  const tempo = requireMotionValue(prepareHumanBeatSequence(context, { bpm: 120, count: 1, lead: 0.5 }));
  // At 120 bpm the default source's first beat lies one period, 0.5 s, in.
  assert.equal(tempo.phases.time("lift1"), 0.25);
  assert.equal(tempo.phases.time("beat1"), 0.5);
  assert.equal(tempo.phases.end, 1);
  const invalid = prepareHumanBeatSequence(context, { bpm: 120, count: 1, lead: 1.5 });
  assert.equal(invalid.value, null);
  const finding = readMotionFinding(invalid);
  assert.equal(finding.kind, "parameter");
  assert.equal(finding.path, "lead");
});

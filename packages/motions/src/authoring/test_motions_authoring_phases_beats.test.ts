import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { captureRefusal } from "../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Prepare beat grids in action seconds.
 *
 * Scenarios:
 * 1. A stated tempo sets the interval, bar starts and accents.
 * 2. Exact cues preserve their instants. Regularized cues spread between the
 *    original first and last instants. Beat phase reads repeatably.
 * 3. Invalid tempo, meter, accents or cue spacing refuse at their input axes.
 * 4. Beat windows preserve irregular lift-to-cue timing and their final hold
 *    when the occurrence's moving phases would normally stretch.
 */
export async function test_motions_authoring_phases_beats(): Promise<void> {
  await testTempo();
  await testCues();
}

/**
 * A steady tempo gives action-local beats, bars, accents and spans.
 *
 * Scenarios:
 * 1. At 120 BPM, beats are 0.5 s apart and start at the declared 0.25 s lead.
 * 2. Three beats form a bar, with its second beat accented.
 * 3. A one-beat clock uses the default lead and accent with an empty span list.
 * 4. A zero tempo, fractional count, zero meter and out-of-bar accent refuse.
 */
async function testTempo(): Promise<void> {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { offset: 10 },
  );
  const spec: IAutoMovieMotionHumanPhases.IBeats = {
    source: { type: "tempo", bpm: 120, offset: 0.25 },
    count: 7,
    meter: 3,
    accents: [2],
  };
  const clock: IAutoMovieMotionHumanPhasesBeats =
    AutoMovieMotionHumanPhases.beats(context, spec);
  close("tempo beats", clock.beats, [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25]);
  close("bar onsets", clock.bars, [0.25, 1.75, 3.25]);
  close("second beat of each bar", clock.accents, [0.75, 2.25]);
  close("half-second spans", clock.spans, [0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);

  const single: IAutoMovieMotionHumanPhasesBeats =
    AutoMovieMotionHumanPhases.beats(context, {
      source: { type: "tempo", bpm: 120 },
      count: 1,
    });
  close("default first beat", single.beats, [0]);
  close("default accent", single.accents, [0]);
  close("a lone beat has no spans", single.spans, []);

  for (const [axis, invalid] of [
    ["source.bpm", { ...spec, source: { type: "tempo", bpm: 0 } }],
    ["count", { ...spec, count: 1.5 }],
    ["meter", { ...spec, meter: 0 }],
    ["accents[0]", { ...spec, accents: [4] }],
  ] as const)
    refused(context, invalid, "parameter", axis);
}

/**
 * Cue clocks place their requested beats and supply spans for local phase.
 *
 * Scenarios:
 * 1. Select the first four named cues in range, snapping a cue 0.5 ns early
 *    to the start. Exact mode preserves the uneven intervals.
 * 2. The middle of the 0.75 s interval has phase 0.5 in any sample order.
 * 3. Regularized mode divides the 2 s endpoint span into thirds.
 * 4. With the default meter and accent, the fifth beat starts a new bar.
 * 5. Too few, no matching, and coincident beats give distinct refusals.
 */
async function testCues(): Promise<void> {
  const cues: readonly IAutoMovieScheduleCue[] = [
    { name: "pulse", time: 9.5 },
    { name: "pulse", time: 10 - 0.5e-9 },
    { name: "noise", time: 10.125 },
    { name: "pulse", time: 10.5 },
    { name: "pulse", time: 11.25 },
    { name: "pulse", time: 12 },
    { name: "pulse", time: 13 },
    { name: "pulse", time: 13 },
  ];
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(await humanFixtureBody("m-average"), {}, {
      offset: 10,
    }),
    cue: (track: string): readonly IAutoMovieScheduleCue[] =>
      track === "drums" ? cues : [],
  };
  const source: IAutoMovieMotionHumanPhases.IBeatSource = {
    type: "cues",
    entity: "drums",
    event: "pulse",
  };
  const spec: IAutoMovieMotionHumanPhases.IBeats = { source, count: 4 };
  const exact: IAutoMovieMotionHumanPhasesBeats =
    AutoMovieMotionHumanPhases.beats(context, spec);
  close("exact cue beats", exact.beats, [0, 0.5, 1.25, 2]);
  close("uneven cue spans", exact.spans, [0.5, 0.75, 0.75]);

  const anchored: IAutoMovieMotionHumanPhases.IBeatSequence =
    AutoMovieMotionHumanPhases.beatSequence(
      { ...context, tempo: 2, cue: () => cues.slice(2) },
      {
        source: { type: "cues", entity: "drums", event: "pulse" },
        bpm: 120,
        count: 3,
        lead: 0.5,
        finish: "settled",
      },
    );
  close(
    "fixed beat windows and final hold",
    anchored.windows.flatMap(({ leave, time }) => [
      anchored.phases.time(leave),
      anchored.phases.time(time),
    ]).concat([anchored.phases.time("settled"), anchored.phases.end]),
    [0.25, 0.5, 0.875, 1.25, 1.625, 2, 2, 2.75],
  );

  const phase: (t: number) => number =
    AutoMovieMotionHumanPhases.prepareProgress({
      from: exact.beats[1]!,
      to: exact.beats[2]!,
      shape: "linear",
    });
  close(
    "phase samples",
    [phase(1.25), phase(0.875), phase(0.5), phase(0.875)],
    [1, 0.5, 0, 0.5],
  );

  const regularized: IAutoMovieMotionHumanPhasesBeats =
    AutoMovieMotionHumanPhases.beats(context, {
      ...spec,
      source: { ...source, mode: "regularized" },
    });
  close("regularized cue beats", regularized.beats, [0, 2 / 3, 4 / 3, 2]);
  close("regularized spans", regularized.spans, [2 / 3, 2 / 3, 2 / 3]);

  const defaults: IAutoMovieMotionHumanPhasesBeats =
    AutoMovieMotionHumanPhases.beats(context, { ...spec, count: 5 });
  close("default meter", defaults.bars, [0, 3]);
  close("downbeat accent", defaults.accents, [0, 3]);

  refused(context, { ...spec, count: 7 }, "parameter", "count");
  refused(context, { ...spec, count: 6 }, "parameter", "beat interval");
  refused(
    context,
    { ...spec, source: { ...source, event: "absent" } },
    "participant",
    "source.entity",
  );
}

/** Compare action seconds and unitless fractions within 1e-12. */
function close(
  title: string,
  actual: readonly number[],
  expected: readonly number[],
): void {
  assert.deepEqual(actual.length, expected.length, `${title} count`);
  expected.forEach((value: number, k: number): void => {
    assert.ok(nclose(actual[k]!, value, 1e-12), `${title} ${k + 1}`);
  });
}

/** Check a refusal's class and the input axis it identifies. */
function refused(
  context: IAutoMovieMotionHumanActionContext,
  spec: IAutoMovieMotionHumanPhases.IBeats,
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
): void {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanPhases.beats(context, spec),
  );
  assert.deepEqual([error?.kind, error?.axis], [kind, axis], `${axis} refusal`);
}

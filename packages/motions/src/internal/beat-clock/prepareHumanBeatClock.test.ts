import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBeatClock } from "./prepareHumanBeatClock";
import { prepareHumanBeatSequence } from "./prepareHumanBeatSequence";
import { readHumanBeatTimes } from "./readHumanBeatTimes";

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

const cueSource = {
  type: "cues",
  entity: "drums",
  event: "pulse",
} as const satisfies IAutoMovieMotionHumanPhases.IBeatSource;

const context: IAutoMovieMotionHumanActionContext = timingContext(cues);

function timingContext(
  trackCues: readonly IAutoMovieScheduleCue[],
): IAutoMovieMotionHumanActionContext {
  return {
    subject: "clock",
    params: {},
    offset: 10,
    tempo: 2,
    get body(): never {
      return needOnlyTiming();
    },
    get skill(): never {
      return needOnlyTiming();
    },
    get entry(): never {
      return needOnlyTiming();
    },
    prepareAim: needOnlyTiming,
    action: needOnlyTiming,
    performer: needOnlyTiming,
    prop: needOnlyTiming,
    meeting: needOnlyTiming,
    cue: (track: string): readonly IAutoMovieScheduleCue[] =>
      track === "drums" ? trackCues : [],
    obstacles: needOnlyTiming,
    random: needOnlyTiming,
    series: needOnlyTiming,
  };
}

function needOnlyTiming(): never {
  throw new Error("The beat clock has no pose or behavior inputs");
}

describe("preparing a beat clock", () => {
  test("reads only the selected cue times and snaps start jitter to zero", () => {
    assert.deepEqual(readHumanBeatTimes(context, cueSource, 4), [0, 0.5, 1.25, 2]);
    assert.deepEqual(
      readHumanBeatTimes(context, { ...cueSource, mode: "regularized" }, 4),
      [0, 2 / 3, 4 / 3, 2],
    );
  });

  test("lays out tempo beats, bar openings and one-based accents", () => {
    assert.deepEqual(
      prepareHumanBeatClock(context, {
        source: { type: "tempo", bpm: 120, offset: 0.25 },
        count: 7,
        meter: 3,
        accents: [2],
      }),
      {
        beats: [0.25, 0.75, 1.25, 1.75, 2.25, 2.75, 3.25],
        bars: [0.25, 1.75, 3.25],
        accents: [0.75, 2.25],
        spans: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
      },
    );

    assert.deepEqual(
      prepareHumanBeatClock(context, {
        source: { type: "tempo", bpm: 120 },
        count: 1,
      }),
      { beats: [0], bars: [0], accents: [0], spans: [] },
    );
  });

  test("measures actual cue spans and uses downbeats with the default meter", () => {
    const clock = prepareHumanBeatClock(context, { source: cueSource, count: 5 });
    assert.deepEqual(clock.spans, [0.5, 0.75, 0.75, 1]);
    assert.deepEqual(clock.bars, [0, 3]);
    assert.deepEqual(clock.accents, [0, 3]);

    const regular = prepareHumanBeatClock(context, {
      source: { ...cueSource, mode: "regularized" },
      count: 4,
    });
    for (const span of regular.spans)
      assert.ok(Math.abs(span - 2 / 3) <= 1e-12);
  });

  test("distinguishes invalid inputs from an absent cue track", () => {
    const cases: readonly [
      IAutoMovieMotionHumanPhases.IBeats,
      AutoMovieMotionHumanRefusal["kind"],
      string,
    ][] = [
      [{ source: { type: "tempo", bpm: 0 }, count: 1 }, "parameter", "source.bpm"],
      [{ source: cueSource, count: 1.5 }, "parameter", "count"],
      [{ source: cueSource, count: 2, meter: 0 }, "parameter", "meter"],
      [{ source: cueSource, count: 2, meter: 3, accents: [4] }, "parameter", "accents[0]"],
      [{ source: cueSource, count: 7 }, "parameter", "count"],
      [{ source: cueSource, count: 6 }, "parameter", "beat interval"],
      [{ source: { ...cueSource, event: "absent" }, count: 4 }, "participant", "source.entity"],
    ];
    for (const [props, kind, axis] of cases)
      assert.throws(
        () => prepareHumanBeatClock(context, props),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === kind &&
          error.axis === axis,
      );
  });
});

test("pins irregular beat windows and the tail despite the action tempo", () => {
  const prepared = prepareHumanBeatSequence(
    timingContext(cues.slice(2)),
    { source: cueSource, bpm: 120, count: 3, lead: 0.5, finish: "settled" },
  );

  // The cue intervals are 0.5, 0.75 and 0.75 s. Begin each lift halfway
  // through its interval and hold another 0.75 s after the final beat.
  assert.deepEqual(
    prepared.windows.flatMap(({ leave, time }) => [
      prepared.phases.time(leave),
      prepared.phases.time(time),
    ]),
    [0.25, 0.5, 0.875, 1.25, 1.625, 2],
  );
  assert.equal(prepared.phases.time("settled"), 2);
  assert.equal(prepared.phases.end, 2.75);
});

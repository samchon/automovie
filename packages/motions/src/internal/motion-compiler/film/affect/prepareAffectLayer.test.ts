import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPulses,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";
import type { IFilmLayer } from "../layers/IFilmLayer";
import type { IAffectKey } from "./IAffectKey";
import { prepareAffectDisplay } from "./prepareAffectDisplay";
import { prepareAffectLayer } from "./prepareAffectLayer";
import { repeatAffectBeat } from "./repeatAffectBeat";

type Tracks = readonly IAutoMovieMotionHumanPreparedJoint[];
type Train = IAutoMovieMotionHumanPulses.ITrain;

/** A nod that peaks at two fifths and a burst a tenth of a second long. */
const NOD: IAutoMovieMotionHumanPulses = {
  name: "nod",
  time: 0,
  duration: 6,
  amplitude: 1,
  pulses: [
    {
      angles: [{ bone: "head", x: 10 }, { bone: "chest", y: -5 }],
      pattern: {
        type: "keys",
        keys: [
          { value: 0 },
          { share: 0.4, value: 1 },
          { share: 1, value: 0 },
        ],
      },
    },
  ],
};

const BURST: IAutoMovieMotionHumanPulses = {
  ...NOD,
  name: "burst",
  duration: 1,
  pulses: [
    {
      angles: [{ bone: "head", x: 10 }],
      pattern: {
        type: "keys",
        keys: [
          { share: 0.7, value: 0 },
          { share: 0.7, seconds: 0.1, value: 1 },
          { share: 1, value: 0 },
        ],
      },
    },
  ],
};

const TRAIN: Train = {
  type: "train",
  interval: 1,
  beat: [
    { seconds: 0, value: 0 },
    { seconds: 0.1, value: 1 },
    { seconds: 0.35, value: 0 },
  ],
};

function shown(
  display: IAutoMovieMotionHumanPulses,
  start: number = 0,
): Tracks {
  return requireMotionValue(prepareAffectDisplay(display, start));
}

function repeated(
  train: Partial<Train>,
  length: number,
  amplitude: number = 1,
): readonly IAffectKey[] {
  return repeatAffectBeat(
    { ...TRAIN, ...train },
    length,
    amplitude,
    AutoMovieCoreRandom.createRandom("train"),
  );
}

/** The seconds at which a train's value is a whole beat's peak. */
function peaks(keys: readonly IAffectKey[]): readonly number[] {
  return keys
    .filter(([, value]: IAffectKey): boolean => value === 1)
    .map(([time]: IAffectKey): number => time);
}

describe("a display", () => {
  test("moves its bones over its duration only, keyed at its shares", () => {
    const tracks: Tracks = shown(NOD, 3);
    assert.deepEqual(
      tracks.map(({ bone, blend, start, end }) => [bone, blend, start, end]),
      [
        ["head", "add", 3, 9],
        ["chest", "add", 3, 9],
      ],
    );
    for (const track of tracks)
      assert.deepEqual(track.angles.times, [3, 3 + 0.4 * 6, 9]);
  });

  test("scales every angle by the amplitude and stretches to the duration", () => {
    const twice: Tracks = shown({ ...NOD, amplitude: 2 });
    shown(NOD).forEach((track, i) =>
      assert.deepEqual(
        twice[i]!.angles.coefficients,
        track.angles.coefficients.map((value: number): number => 2 * value),
      ),
    );
    assert.deepEqual(
      shown({ ...NOD, duration: 10 }, 1)[0]!.angles.times,
      [1, 5, 11],
    );
  });

  test("refuses a duration that cannot hold its burst and admits one just longer", () => {
    const short: ReturnType<typeof prepareAffectDisplay> =
      prepareAffectDisplay({ ...BURST, duration: 0.3 }, 0);
    assert.ok(!short.success);
    assert.equal(short.errors[0]!.axis, "pulses[0].pattern.keys[1]");
    assert.equal(shown({ ...BURST, duration: 0.34 }).length, 1);
  });

  test("refuses numbers no display can have", () => {
    const train = (change: Partial<Train>): IAutoMovieMotionHumanPulses => ({
      ...NOD,
      pulses: [
        { angles: NOD.pulses[0]!.angles, pattern: { ...TRAIN, ...change } },
      ],
    });
    for (const [display, axis] of [
      [{ ...NOD, duration: 0 }, "duration"],
      [{ ...NOD, duration: Infinity }, "duration"],
      [{ ...NOD, amplitude: NaN }, "amplitude"],
      [train({ interval: 0 }), "pulses[0].pattern.interval"],
      [train({ spread: 1 }), "pulses[0].pattern.spread"],
    ] as const) {
      const refused: ReturnType<typeof prepareAffectDisplay> =
        prepareAffectDisplay(display, 2);
      assert.ok(!refused.success);
      assert.deepEqual(
        refused.errors.map(({ axis: found, location }) => [
          found,
          location?.filmTime,
        ]),
        [[axis, 2]],
      );
    }
  });
});

describe("a train of beats", () => {
  test("repeats at its interval while a whole beat fits and ends at rest", () => {
    const keys: readonly IAffectKey[] = repeated({}, 3.2);
    assert.deepEqual(peaks(keys), [0.1, 1.1, 2.1]);
    assert.deepEqual(keys.at(-1), [2.35, 0]);
    assert.deepEqual(repeated({}, 0.3), []);
  });

  test("starts at its share of the interval and draws each interval within its spread", () => {
    const times: readonly number[] = peaks(
      repeated({ first: 1 / 3, spread: 0.3 }, 20),
    );
    assert.ok(Math.abs(times[0]! - (1 / 3 + 0.1)) < 1e-12);
    const gaps: readonly number[] = times
      .slice(1)
      .map((time: number, i: number): number => time - times[i]!);
    assert.ok(gaps.length > 10);
    for (const gap of gaps)
      assert.ok(gap >= 0.7 - 1e-12 && gap <= 1.3 + 1e-12, `gap ${gap}`);
    assert.ok(new Set(gaps).size > 1);
  });

  test("goes on from where the last beat stands when the next cuts it, in time order", () => {
    const keys: readonly IAffectKey[] = repeated({ interval: 0.225 }, 1);
    // Half of the fall is over when the next beat starts.
    assert.ok(Math.abs(keys[2]![0] - 0.225) < 1e-12);
    assert.ok(Math.abs(keys[2]![1] - 0.5) < 1e-12);
    keys.forEach(([time]: IAffectKey, i: number): void =>
      assert.ok(i === 0 || time > keys[i - 1]![0]),
    );
    assert.equal(keys.at(-1)![1], 0);
  });

  test("gives each beat its size and plays no more than it has", () => {
    const keys: readonly IAffectKey[] = repeated({ sizes: [1, 0.5] }, 10);
    assert.deepEqual(
      keys
        .filter(([, value]: IAffectKey): boolean => value !== 0)
        .map(([, value]: IAffectKey): number => value),
      [1, 0.5],
    );
  });

  test("grows and fades over its envelope", () => {
    const values: readonly number[] = repeated(
      { envelope: { rise: 0.25, fall: 0.25 } },
      8,
    )
      .filter(([, value]: IAffectKey): boolean => value !== 0)
      .map(([, value]: IAffectKey): number => value);
    assert.ok(values[0]! < values[1]! && values[1]! < values[2]!);
    assert.equal(values[3], 1);
    assert.ok(values.at(-1)! < values.at(-2)!);
  });

  test("quickens with the amplitude within its range", () => {
    const count = (amplitude: number): number =>
      peaks(
        repeated({ quickens: { minimum: 0.5, maximum: 2 } }, 10, amplitude),
      ).length;
    assert.deepEqual([0.25, 0.5, 1, 2, 4].map(count), [5, 5, 10, 20, 20]);
  });
});

test("draws the same beats for the same seed and others for another", () => {
  const coefficients = (seed: string): readonly (readonly number[])[] =>
    shown({
      ...NOD,
      seed,
      pulses: [
        {
          angles: [{ bone: "head", x: 1 }],
          pattern: { ...TRAIN, spread: 0.3 },
        },
      ],
    }).map(({ angles }) => [...angles.times]);
  assert.deepEqual(coefficients("a"), coefficients("a"));
  assert.notDeepEqual(coefficients("a"), coefficients("b"));
});

test("starts a display at the instant of an event and keeps the others when one is refused", () => {
  const instant = (
    time: AutoMovieMotionHumanScheduledInstant,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> =>
    typeof time === "number"
      ? { success: true, value: time }
      : time.of === "punchline"
        ? { success: true, value: 4 }
        : {
            success: false,
            value: null,
            errors: [
              toHumanMotionError({
                kind: "participant",
                axis: "of",
                value: time.of,
                reason: "nothing has that name",
                fix: "name an anchor",
              }),
            ],
          };
  const layer: ReturnType<typeof prepareAffectLayer> = prepareAffectLayer(
    [
      { ...NOD, time: { of: "punchline", event: "end" } },
      { ...NOD, time: 1, duration: -1 },
      { ...NOD, time: { of: "nobody" } },
      { ...NOD, time: 2 },
    ],
    instant,
  );
  assert.ok(!layer.success && layer.value !== null);
  assert.deepEqual(
    layer.errors.map(({ axis }: IAutoMovieMotionError) => axis),
    ["duration", "of"],
  );
  assert.equal(layer.errors[0]!.location?.filmTime, 1);
  assert.deepEqual(
    [...new Set(tracks(layer.value).map(({ start }) => start))],
    [4, 2],
  );
  const alone: ReturnType<typeof prepareAffectLayer> = prepareAffectLayer(
    [{ ...NOD, time: { of: "nobody" } }],
    instant,
  );
  assert.ok(!alone.success && alone.value === null);
});

function tracks(
  layer: IFilmLayer,
): readonly IAutoMovieMotionHumanPreparedTrack[] {
  return layer.prepare({} as IAutoMovieMotionHumanLayer.IContext, {
    start: 0,
    end: 10,
  }).tracks;
}

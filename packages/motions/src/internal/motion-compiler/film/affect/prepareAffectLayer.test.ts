import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";
import type { IFilmLayer } from "../layers/IFilmLayer";
import type { IAffectKey } from "./IAffectKey";
import { affectTrain } from "./affectTrain";
import { prepareAffectDisplay } from "./prepareAffectDisplay";
import { prepareAffectLayer } from "./prepareAffectLayer";

type Tracks = readonly IAutoMovieMotionHumanPreparedJoint[];

function shown(
  display: Partial<IAutoMovieMotionHumanAffect.IDisplay> &
    Pick<IAutoMovieMotionHumanAffect.IDisplay, "kind">,
  start: number = 0,
): Tracks {
  return requireMotionValue(
    prepareAffectDisplay({ time: start, ...display }, start),
  );
}

test("moves its bones over the display only, at rest at both ends", () => {
  const tracks: Tracks = shown({ kind: "yawn" }, 3);
  assert.deepEqual(
    tracks.map(({ bone, blend, start, end }) => [bone, blend, start, end]),
    [
      ["jaw", "add", 3, 9],
      ["head", "add", 3, 9],
      ["chest", "add", 3, 9],
    ],
  );
  // A yawn peaks at two fifths of its length.
  for (const track of tracks)
    assert.deepEqual(track.angles.times, [3, 3 + 0.4 * 6, 9]);
});

test("scales every angle by the amplitude and stretches to the duration", () => {
  const once: Tracks = shown({ kind: "sigh" });
  const twice: Tracks = shown({ kind: "sigh", amplitude: 2 });
  once.forEach((track, i) =>
    assert.deepEqual(
      twice[i]!.angles.coefficients,
      track.angles.coefficients.map((value: number): number => 2 * value),
    ),
  );
  assert.deepEqual(
    shown({ kind: "yawn", duration: 10 }, 1)[0]!.angles.times,
    [1, 5, 11],
  );
});

test("refuses a sneeze too short for its burst and admits one just longer", () => {
  assert.equal(
    prepareAffectDisplay({ kind: "sneeze", time: 0, duration: 0.3 }, 0).success,
    false,
  );
  assert.ok(shown({ kind: "sneeze", duration: 0.34 }).length > 0);
});

test("draws the same sob for the same seed and another for another", () => {
  const coefficients = (seed: string): readonly (readonly number[])[] =>
    shown({ kind: "sob", seed }).map(({ angles }) => [...angles.coefficients]);
  assert.deepEqual(coefficients("a"), coefficients("a"));
  assert.notDeepEqual(coefficients("a"), coefficients("b"));
});

test("spaces a train of pulses within 30 % of its interval, in time order", () => {
  const keys: readonly IAffectKey[] = affectTrain(
    AutoMovieCoreRandom.createRandom("train"),
    10,
    1,
    0.1,
    0.25,
  );
  const peaks: readonly number[] = keys
    .filter(([, value]: IAffectKey): boolean => value === 1)
    .map(([time]: IAffectKey): number => time);
  assert.ok(peaks.length > 5 && peaks.at(-1)! < 10);
  for (let i: number = 1; i < peaks.length; ++i) {
    const gap: number = peaks[i]! - peaks[i - 1]!;
    assert.ok(gap >= 0.7 - 1e-12 && gap <= 1.3 + 1e-12, `gap ${gap}`);
  }
  for (const interval of [0.25, 1])
    affectTrain(
      AutoMovieCoreRandom.createRandom("order"),
      6,
      interval,
      0.1,
      0.25,
    ).forEach(([time, value]: IAffectKey, i: number, all): void => {
      assert.ok(i === 0 || time > all[i - 1]![0]);
      assert.ok(value >= 0 && value <= 1);
    });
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
      { kind: "laugh", time: { of: "punchline", event: "end" } },
      { kind: "gasp", time: 1, duration: 0.1 },
      { kind: "yawn", time: { of: "nobody" } },
      { kind: "yawn", time: 2 },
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
    [{ kind: "yawn", time: { of: "nobody" } }],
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

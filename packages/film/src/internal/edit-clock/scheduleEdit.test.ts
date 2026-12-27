import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerQueryContext,
  IAutoMovieSequence,
  IAutoMovieSequenceShot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISourceRange } from "./ISourceRange";
import { exactSeconds } from "./exactSeconds";
import { layoutEdit } from "./layoutEdit";
import { scheduleEdit } from "./scheduleEdit";

function schedulePlays(
  plays: readonly {
    shot: string;
    duration: number;
    start?: number;
    rate?: number;
    dissolve?: number;
  }[],
  fps: number,
  id: string = "seq",
): IAutoMovieCompilerFilm.ISchedule {
  const range: ISourceRange = { start: exactSeconds(0), end: exactSeconds(8), events: [] };
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id, type: "sequence", name: null, rate: { numerator: fps, denominator: 1 },
    entries: plays.map(({ shot, duration, start = 0, rate = 1, dissolve }, i):
      IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> => ({
      id: "play-" + i, type: "play", shot: { type: "reference", target: "shot", id: shot },
      trim: { type: "seconds", start, duration }, playbackRate: rate,
      transition: dissolve === undefined ? null : {
        kind: "crossDissolve", inOffset: 0, outOffset: dissolve,
      },
    })),
  };
  const edit = layoutEdit(sequence, new Map(sequence.entries.map(({ id }) => [id, range])));
  assert.ok(edit.success);
  const result = scheduleEdit(edit.value);
  assert.ok(result.success);
  return result.value;
}

test("publishes central frame ownership even for occurrences with no live frames", (): void => {
  const schedule = schedulePlays([
    { shot: "a", duration: 0.7 },
    { shot: "b", duration: 0.1 },
    { shot: "a", duration: 1.2 },
    { shot: "c", duration: 0.1 },
  ], 2);
  assert.deepEqual(schedule.deliveredCut.map((row) => row.liveFrames),
    [[0, 2], [2, 2], [2, 4], [4, 4]]);
});

test("keeps both central and visible trims through a transition", (): void => {
  const schedule = schedulePlays([
    { shot: "a", duration: 1, dissolve: 0.125 },
    { shot: "b", duration: 0.5, start: 0.25, rate: 2 },
    { shot: "c", duration: 0.75 },
  ], 2);
  assert.deepEqual(schedule.deliveredCut.map((row) => row.liveFrames), [[0, 2], [2, 3], [3, 4]]);
  const [a, b] = schedule.deliveredCut;
  assert.equal(a?.play?.trim.duration, 1.125);
  assert.equal(a?.play?.central.duration, 1);
  assert.equal(b?.play?.trim.start, 0.25);
  assert.equal(b?.play?.playbackRate, 2);
});

test("spans each transition from its incoming entry's start over its duration", () => {
  const spans = schedulePlays([
    { shot: "a", duration: 1 },
    { shot: "b", duration: 0.5, dissolve: 0.5 },
    { shot: "c", duration: 1 },
  ], 4).transitionSpans;
  assert.deepEqual(spans, [
    { entry: 2, from: "b", to: "c", kind: "crossDissolve", start: 1.5, end: 2, duration: 0.5 },
  ]);
});

test("keeps two source clocks when a shot dissolves into its slower replay", () => {
  const schedule = schedulePlays([
    { shot: "x", start: 0.5, duration: 1, rate: 2, dissolve: 0.5 },
    { shot: "x", start: 0.5, duration: 2, rate: 0.5 },
  ], 4, "Seq/One");
  assert.equal(schedule.terminal, 4.5);
  assert.equal(schedule.frames.length, 18);
  assert.deepEqual(schedule.transitionSpans, [
    { entry: 1, from: "x", to: "x", kind: "crossDissolve", start: 0.5, end: 1, duration: 0.5 },
  ]);
  const [first, replay] = schedule.deliveredCut;
  assert.equal(first?.play?.played, 1);
  assert.equal(first?.play?.trim.duration, 2);
  assert.equal(first?.play?.playbackRate, 2);
  assert.equal(replay?.play?.played, 4);
  assert.equal(replay?.play?.trim.duration, 2);
  assert.equal(replay?.play?.playbackRate, 0.5);
  assert.deepEqual(schedule.frames.slice(1, 5).map(({ entries }) => entries), [
    ["play-0"], ["play-0", "play-1"], ["play-0", "play-1"], ["play-1"],
  ]);
  const middle = schedule.frames[3]!;
  assert.equal(middle.productionSecond, 0.75);
  assert.equal(middle.live, "play-1");
  assert.equal(middle.shown, "play-1");
  assert.equal(middle.transition?.kind, "crossDissolve");
  assert.equal(middle.transition?.progress, 0.5);
  assert.deepEqual(middle.sources.map(({ entryId, shotId }) => [entryId, shotId]), [
    ["play-0", "x"], ["play-1", "x"],
  ]);
  assert.equal(middle.sources[0]!.shotSecond, 2);
  assert.equal(middle.sources[0]!.filmSecond, 2);
  assert.equal(middle.sources[1]!.shotSecond, 0.625);
  assert.equal(middle.sources[1]!.filmSecond, 0.625);
});

test("uses the outgoing handle until the end of a half-second dissolve", () => {
  const schedule = schedulePlays([
    { shot: "a", duration: 0.5, dissolve: 0.5 },
    { shot: "b", duration: 1 },
  ], 4, "Seq/One");
  assert.equal(schedule.terminal, 1.5);
  assert.equal(schedule.frames.length, 6);
  assert.deepEqual(schedule.transitionSpans, [
    { entry: 1, from: "a", to: "b", kind: "crossDissolve", start: 0.5, end: 1, duration: 0.5 },
  ]);
  assert.deepEqual(schedule.frames.map(({ entries }) => entries), [
    ["play-0"], ["play-0"], ["play-0", "play-1"], ["play-0", "play-1"], ["play-1"], ["play-1"],
  ]);
  assert.equal(schedule.frames[2]!.transition?.progress, 0);
  assert.equal(schedule.frames[3]!.live, "play-1");
  assert.equal(schedule.frames[3]!.shown, "play-1");
  assert.equal(schedule.frames[3]!.transition?.progress, 0.5);
  assert.equal(schedule.frames[4]!.transition, null);
  const { sources } = schedule.frames[3]!;
  assert.deepEqual(sources.map(({ entryId, shotId }) => [entryId, shotId]), [
    ["play-0", "a"], ["play-1", "b"],
  ]);
  assert.equal(sources[0]!.shotSecond, 0.75);
  assert.equal(sources[0]!.filmSecond, 0.75);
  assert.equal(sources[1]!.shotSecond, 0.25);
  assert.equal(sources[1]!.filmSecond, 0.25);
});

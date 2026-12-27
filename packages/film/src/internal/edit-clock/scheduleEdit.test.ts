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
): IAutoMovieCompilerFilm.ISchedule {
  const range: ISourceRange = { start: exactSeconds(0), end: exactSeconds(8), events: [] };
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "seq", type: "sequence", name: null, rate: { numerator: fps, denominator: 1 },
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

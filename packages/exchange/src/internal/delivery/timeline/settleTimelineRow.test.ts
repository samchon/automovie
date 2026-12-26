import assert from "node:assert/strict";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import { describe, test } from "vitest";

import { settleTimelineRow } from "./settleTimelineRow";

type IPlayRow = Extract<IAutoMovieCompilerFilm.ICutEntry, { type: "play" }>;

/** A play of one shot from output second one to two, live in frames 24 to 48. */
function row(change: Partial<IPlayRow> = {}, play: Partial<IPlayRow["play"]> = {}): IPlayRow {
  return {
    type: "play", entryId: "b", start: 1, end: 2, activeStart: 1, activeEnd: 2, filler: null, liveFrames: [24, 48],
    play: {
      shotId: "b", playbackRate: 1, played: 1, transition: null,
      central: { start: 3, end: 4, duration: 1 }, trim: { start: 3, end: 4, duration: 1 },
      ...play,
    },
    ...change,
  };
}

describe("settleTimelineRow", (): void => {
  test("gives a sound row back with its own values, its handles included", (): void => {
    const before: IPlayRow = row({ start: 0, end: 1, activeStart: 0, activeEnd: 1.25, liveFrames: [0, 24] });
    const blended: IPlayRow = row({ activeStart: 0.75 },
      { transition: { kind: "crossDissolve", inOffset: 0, outOffset: 0.5 } });
    assert.deepEqual(settleTimelineRow(blended, before), blended);
  });

  test("starts the first row at zero and no row before the one ahead of it", (): void => {
    const first: IAutoMovieCompilerFilm.ICutEntry = settleTimelineRow(row(), undefined);
    assert.deepEqual([first.start, first.end, first.activeStart, first.liveFrames], [0, 2, 0, [0, 48]]);
    const back: IAutoMovieCompilerFilm.ICutEntry =
      settleTimelineRow(row({ start: 0.5, end: 0.75, liveFrames: [12, 18] }), row());
    assert.deepEqual([back.start, back.end, back.liveFrames], [1, 1, [48, 48]]);
  });

  test("replaces what has no end, a part of a frame, a standing speed and a blend without length", (): void => {
    const settled: IAutoMovieCompilerFilm.ICutEntry = settleTimelineRow(
      row(
        { end: Infinity, activeStart: -Infinity, activeEnd: Infinity, liveFrames: [24, 47.5] },
        {
          playbackRate: 0, central: { start: Infinity, end: 4, duration: 1 },
          transition: { kind: "fade", inOffset: 0, outOffset: 0 },
        },
      ),
      row({ start: 0, end: 1, liveFrames: [0, 24] }),
    );
    assert.ok(settled.type === "play");
    assert.deepEqual([settled.start, settled.end, settled.activeStart, settled.activeEnd, settled.liveFrames],
      [1, 1, 1, 1, [24, 24]]);
    assert.deepEqual([settled.play.playbackRate, settled.play.central.start, settled.play.transition], [1, 0, null]);
  });
});

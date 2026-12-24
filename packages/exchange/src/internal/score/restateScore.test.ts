import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieScore } from "@automovie/interface";

import type { IKeyedScoreReading } from "./IKeyedScoreReading";
import { restateScore } from "./restateScore";

/** One written note of a height at an onset, which lasts two ticks. */
function note(pitch: number, onset: number, seconds: IAutoMovieScore.INote["seconds"]): IAutoMovieScore.INote {
  return {
    track: 0, channel: 0, pitch, velocity: 64, onset, duration: 2, voice: null, staff: null,
    display: null, instrument: null, grace: null, cue: false, marks: [], seconds,
  };
}

describe("restateScore", (): void => {
  test("restates ticks of a time code on quarter notes of one second without rounding", (): void => {
    // Three ticks in 1001/1000 seconds. Tick 6 falls on 2.002 s.
    const score: IKeyedScoreReading = restateScore({
      format: "midi",
      clock: { type: "second", numerator: 3000, denominator: 1001 },
      tempos: [{ tick: 3, secondsPerQuarter: 0.5, second: 1.001 }],
      meters: [{ tick: 3, numerator: 2, denominator: 4, groups: null, ambiguous: false }],
      bars: [{ tick: 3, length: 5, name: null }],
      played: [{ bar: 0, pass: 1, second: 0 }],
      beats: [{ tick: 3, second: 1.001, bar: 0, beat: 1 }],
      notes: [note(60, 6, { start: 2.002, end: 2.67 })],
      unsupported: [{ kind: "meter", track: null, tick: 3, reason: "rounded" }],
    });
    assert.equal(score.division, 3000);
    assert.deepEqual(score.tempos, [{ tick: 0, secondsPerQuarter: 1, second: 0 }]);
    assert.deepEqual([score.notes[0]!.onset, score.notes[0]!.duration], [6006, 2002]);
    assert.equal(score.meters[0]!.tick, 3003);
    assert.equal(score.beats[0]!.tick, 3003);
    assert.equal(score.unsupported[0]!.tick, 3003);
    assert.deepEqual(score.findings!.map(({ path }): string => path), ["clock"]);
  });

  test("leaves out a height past the MIDI keys and keeps the findings of the file", (): void => {
    const score: IKeyedScoreReading = restateScore({
      format: "musicxml",
      clock: { type: "quarter", ticks: 1 },
      tempos: [], meters: [], bars: [], played: [], beats: [],
      notes: [note(-1, 0, null), note(0, 1, null), note(127, 2, null), note(128, 3, null)],
      unsupported: [],
      findings: [{ path: "part[0]", reason: "Read otherwise." }],
    });
    assert.deepEqual(score.notes.map(({ pitch }): number => pitch), [0, 127]);
    assert.deepEqual(score.findings!.map(({ path }): string => path), ["part[0]", "part[0]", "part[0]"]);
  });
});

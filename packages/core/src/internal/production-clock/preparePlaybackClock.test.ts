import type {
  IAutoMoviePlaybackEntry,
  IAutoMoviePlaybackSample,
  IAutoMovieSequence,
  IAutoMovieShot,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreFrameClock, AutoMovieCorePlayback } from "../../film/composition";

test("identifies both output projections and no neighbouring fractional frame", (): void => {
  for (const numerator of [24000, 30000, 60000]) {
    const fps: number = numerator / 1001;
    for (const input of [fps, { numerator: 2 * numerator, denominator: 2002 }]) {
      const grid: AutoMovieCoreFrameClock.IPlayback = AutoMovieCoreFrameClock.preparePlayback(input);
      for (let k: number = 1; k <= 2000; ++k) {
        assert.equal(grid.frame(k / fps), k);
        assert.equal(grid.frame(k * 1001 / numerator), k);
        assert.equal(grid.frame((k - 0.5) / fps), null);
      }
    }
  }
  const decimal: AutoMovieCoreFrameClock.IPlayback = AutoMovieCoreFrameClock.preparePlayback(29.97);
  assert.equal(decimal.frame(1001 / 30000), null);
  assert.equal(decimal.frame(100 / 2997), 1);
  // Outside the supported scalar identification domain, a supplied rational
  // still identifies the production clock. Do not infer that spelling.
  const numerator: number = 2 ** 26 + 1;
  const rational: number = 13 * 1001 / numerator;
  assert.notEqual(rational, 13 / (numerator / 1001));
  assert.equal(AutoMovieCoreFrameClock.preparePlayback(numerator / 1001).frame(rational), null);
  assert.equal(AutoMovieCoreFrameClock.preparePlayback({ numerator, denominator: 1001 }).frame(rational), 13);
  const whole: AutoMovieCoreFrameClock.IPlayback = AutoMovieCoreFrameClock.preparePlayback(24);
  for (const invalid of [Infinity, NaN, -1, Number.MIN_VALUE, 9007199254720993 / 24])
    assert.equal(whole.frame(invalid), null);
});

test("keeps frame ownership through accumulated drift without changing arbitrary seeks", (): void => {
  const fps: number = 24000 / 1001;
  const duration: number = 9 * 1001 / 24000;
  const shots: IAutoMovieShot[] = ["a", "b"].map((id: string): IAutoMovieShot => ({
    id, duration, scene: "stage", camera: "eye", name: null,
    cameraMotion: null, performances: [], objectMotions: [],
  }));
  const sequence: IAutoMovieSequence = {
    id: "film", name: null, fps,
    shots: Array.from({ length: 512 }, (_: unknown, i: number): IAutoMovieSequence["shots"][number] => ({
      shot: i % 2 ? "b" : "a", trim: null, transition: null,
    })),
  };
  const samples: IAutoMoviePlaybackSample[] = AutoMovieCorePlayback.playbackFrameSamples(sequence, shots);
  assert.equal(samples.length, 512 * 9);
  for (let i: number = 1; i < 512; ++i) {
    assert.equal(samples[9 * i - 1]!.shot, i % 2 ? "a" : "b");
    assert.equal(samples[9 * i]!.shot, i % 2 ? "b" : "a");
    assert.equal(samples[9 * i]!.time, 0);
    assert.equal(samples[9 * i + 1]!.shot, i % 2 ? "b" : "a");
  }
  const entries: IAutoMoviePlaybackEntry[] =
    AutoMovieCorePlayback.preparePlaybackTimeline(sequence, shots).timeline.entries;
  assert.notEqual(entries[511]!.start, (511 * 9) / fps);
  assert.ok(9 / fps < duration);
  assert.equal(AutoMovieCorePlayback.playbackEntryAt(entries, 9 / fps).shot, "a");
  assert.equal(AutoMovieCorePlayback.playbackEntryAt(entries, duration).shot, "b");
});

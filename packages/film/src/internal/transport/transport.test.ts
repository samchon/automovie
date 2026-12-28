import type { IAutoMovieCompilerFilm, IAutoMovieLoudnessMeter } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { audioStarts } from "./audioStarts";
import { filmTransport } from "./filmTransport";
import { playback } from "./playback";
import { preparePlayback } from "./preparePlayback";

const clock: IAutoMovieCompilerFilm.ITransport = {
  clock: "production", interval: [0, 4], second: 0.25, rate: 1, playing: true, mode: "once",
  grid: { origin: 0, rate: { numerator: 10, denominator: 1 } },
};

test("keeps an off-grid origin, wraps and stops exactly at the closing limit", (): void => {
  const held: ReturnType<typeof playback> = playback(clock, 0.03);
  assert.equal(held.value?.second, 0.25);
  assert.equal(held.value?.next.second, 0.28);
  assert.ok(held.success);
  assert.equal(playback(held.value.next, 0.01).value?.second, 0.25);
  assert.equal(playback(clock, 0.05).value?.second, 0.3);
  const loop: IAutoMovieCompilerFilm.ITransport = { ...clock, mode: "loop" };
  assert.deepEqual(playback(loop, 3.7).value, {
    second: 3.9, wrapped: false, next: { ...loop, second: 3.95, placed: 3.9 },
  });
  assert.deepEqual(playback(loop, 4).value, {
    second: 0.2, wrapped: true, next: { ...loop, second: 0.25, placed: 0.2 },
  });
  assert.deepEqual(playback(clock, 4).value, {
    second: 4, wrapped: false, side: "left", next: { ...clock, second: 4, playing: false },
  });
});

test("offers the loudness meter and the lip-sync limits of the film", (): void => {
  const { createLoudnessMeter, lipSyncLimits } = filmTransport();
  assert.deepEqual(lipSyncLimits, { leadMilliseconds: -45, lagMilliseconds: 125 });
  assert.ok(createLoudnessMeter !== undefined);
  // EBU Tech 3341 case 1: a tone of 1 kHz with peaks at -23 dBFS on two channels reads -23 LUFS.
  const rate: number = 48_000;
  const peak: number = 0.0707945784;
  const tone: Float32Array = Float32Array.from({ length: 2 * rate }, (_, index: number): number =>
    peak * Math.sin(2 * Math.PI * 1_000 * Math.floor(index / 2) / rate));
  const meter: IAutoMovieLoudnessMeter = createLoudnessMeter(2, rate);
  meter.push(tone);
  assert.ok(Math.abs(meter.measure().integratedLufs! + 23) <= 0.1);
});

test("uses source seconds and wall delay independently for every cue", (): void => {
  const cue: IAutoMovieCompilerFilm.ICue = {
    clock: "production", start: 0, rate: 2, offset: 1, duration: 2, gain: 1, pan: 0,
    id: "sound", asset: "a", digest: "d",
  };
  const starts: ReturnType<typeof audioStarts> = audioStarts({ ...clock, rate: 0.5 }, [
    cue, { ...cue, digest: "old" }, { ...cue, start: 1, duration: null },
  ], [{ asset: "a", digest: "d", duration: 6 }]);
  assert.ok(starts.success);
  assert.equal(starts.value[0]?.value?.offset, 1.5);
  assert.equal(starts.value[0]?.value?.duration, 3.5);
  assert.equal(starts.value[0]?.value?.playbackRate, 1);
  assert.equal(starts.value[1]?.success, false);
  assert.equal(starts.value[2]?.value?.delay, 1.5);
  assert.equal(starts.value[2]?.value?.duration, 5);
  // A mix past its range is played at the end of the range, and each field is told.
  const mixed: ReturnType<typeof audioStarts> = audioStarts(clock, [
    { ...cue, gain: -1, pan: 3 }, { ...cue, pan: -2 }, cue,
  ], [{ asset: "a", digest: "d", duration: 6 }]);
  assert.ok(mixed.success);
  assert.deepEqual(mixed.value.map(({ value, warnings }) =>
    [value?.gain, value?.pan, warnings?.map(({ segments }) => segments.at(-1))]),
  [[0, 1, ["gain", "pan"]], [1, -1, ["pan"]], [1, 0, undefined]]);
});

test("audioStarts refuses a cue timing and an asset that no sound can be played from", (): void => {
  const validCue: IAutoMovieCompilerFilm.ICue = {
    clock: "production", start: 0, rate: 1, offset: 0, duration: 1, gain: 1, pan: 0,
    id: "sound", asset: "a", digest: "d",
  };
  const badCues: IAutoMovieCompilerFilm.ICue[] = [
    { ...validCue, id: "before the asset", offset: -0.5 },
    { ...validCue, id: "past the asset", offset: 6.5 },
    { ...validCue, id: "negative length", duration: -1 },
    { ...validCue, id: "standing", rate: 0 },
    { ...validCue, id: "another clock", clock: "film" },
  ];
  const starts = audioStarts(clock, badCues, [
    { asset: "a", digest: "d", duration: 6 },
  ]);
  assert.ok(starts.success);
  for (const item of starts.value) {
    assert.equal(item.success, false);
    assert.equal(item.errors[0]?.producer, "film.audio");
  }
  const badAsset = audioStarts(clock, [validCue], [
    { asset: "a", digest: "d", duration: 0 },
  ]);
  assert.ok(badAsset.success);
  assert.equal(badAsset.value[0]?.success, false);
  assert.equal(badAsset.value[0]?.errors[0]?.producer, "film.audio");
});

test("preparePlayback builds the frame clock once across repeated advances with bit-for-bit parity", (): void => {
  let rateNumeratorReads: number = 0;
  const trackedClock: IAutoMovieCompilerFilm.ITransport = {
    ...clock,
    grid: {
      origin: 0,
      rate: {
        get numerator(): number {
          ++rateNumeratorReads;
          return 24_000;
        },
        denominator: 1001,
      },
    },
  };
  const step = preparePlayback(trackedClock);
  const afterPrep: number = rateNumeratorReads;
  assert.ok(afterPrep >= 1);

  const plainClock: IAutoMovieCompilerFilm.ITransport = {
    ...clock,
    grid: { origin: 0, rate: { numerator: 24_000, denominator: 1001 } },
  };
  for (let i: number = 1; i <= 50; ++i) {
    const dt: number = i * 0.016;
    const fast = step(dt);
    const direct = playback(plainClock, dt);
    assert.ok(fast.success && direct.success);
    assert.ok(Object.is(fast.value.second, direct.value.second));
    assert.equal(fast.value.wrapped, direct.value.wrapped);
    assert.ok(Object.is(fast.value.next.second, direct.value.next.second));
  }
  assert.equal(rateNumeratorReads, afterPrep);

  // Positive control: a larger elapsed time advances the placed second.
  const early = step(0.01);
  const later = step(0.5);
  assert.ok(early.success && later.success && later.value.second > early.value.second);
});

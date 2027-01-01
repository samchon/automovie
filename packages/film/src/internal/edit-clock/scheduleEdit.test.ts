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
import { frameTime } from "./frameTime";
import { layerCover } from "./layerCover";
import { layoutEdit } from "./layoutEdit";
import { pictureIdentity } from "./pictureIdentity";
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

test("Reduce plain edit work while keeping layer shares and matte keys exact", (): void => {
  // 1. Plain-frame edit at 30000/1001 across N=8 and 2N=16 frames:
  //    - reads rate once (0 per-frame frameTime/GCD calls)
  //    - reads edit.layers.length once (0 per-frame layer checks)
  //    - reads span.entry.play once per frame (0 blend/pictureIdentity list passes)
  //    - matches reduced frameTime + pictureIdentity reference bit-for-bit.
  const range: ISourceRange = { start: exactSeconds(0), end: exactSeconds(8), events: [] };
  for (const frameCount of [8, 16]) {
    const duration: number = (frameCount * 1001) / 30_000;
    const seq: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
      id: `plain-${frameCount}`,
      type: "sequence",
      name: null,
      rate: { numerator: 30_000, denominator: 1001 },
      entries: [
        {
          id: "play-0",
          type: "play",
          shot: { type: "reference", target: "shot", id: "a" },
          trim: { type: "seconds", start: 0, duration },
          playbackRate: 1,
          transition: null,
        },
      ],
    };
    const laid = layoutEdit(seq, new Map([["play-0", range]]));
    assert.ok(laid.success);
    const edit = laid.value;
    assert.equal(edit.count, frameCount);

    let rateReads: number = 0;
    let layerLengthReads: number = 0;
    let playReads: number = 0;
    const trackedRate = {
      get numerator(): number {
        ++rateReads;
        return edit.display.rate.numerator;
      },
      get denominator(): number {
        ++rateReads;
        return edit.display.rate.denominator;
      },
    };
    const trackedLayers = new Proxy(edit.layers, {
      get(target, prop, receiver) {
        if (prop === "length") ++layerLengthReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const trackedSpans = edit.spans.map((span) => {
      const origPlay = span.entry.play;
      const entryCopy = { ...span.entry };
      Object.defineProperty(entryCopy, "play", {
        enumerable: true,
        configurable: true,
        get() {
          ++playReads;
          return origPlay;
        },
      });
      return { ...span, entry: entryCopy };
    });
    const trackedEdit = {
      ...edit,
      display: { ...edit.display, rate: trackedRate },
      spans: trackedSpans,
      layers: trackedLayers,
    };
    const scheduled = scheduleEdit(trackedEdit);
    assert.ok(scheduled.success);
    // Rate hoisted once (2 property reads, vs 2*N+2 if frameTime ran per frame).
    assert.equal(rateReads, 2, `rateReads=${rateReads} for N=${frameCount}`);
    // Layers length checked once (1 read, vs >= N+1 if checked per frame).
    assert.equal(layerLengthReads, 1, `layerLengthReads=${layerLengthReads} for N=${frameCount}`);
    // Independent consumer bound: 1 setup read in spanAffines + 1 in close() + 2 in editMetadata + 1 per plain frame.
    const optimizedBound: number = 4 + frameCount;
    assert.equal(playReads, optimizedBound, `playReads=${playReads} for N=${frameCount}`);

    // The old mixer resolved live and shown independently, even for a single span.
    // Keep that reference independent of the single-span fast path.
    let oldRateReads: number = 0;
    let oldPlayReads: number = 0;
    const oldRate = {
      get numerator(): number {
        ++oldRateReads;
        return 30_000;
      },
      get denominator(): number {
        ++oldRateReads;
        return 1001;
      },
    };
    const oldSpan = {
      ...edit.spans[0]!,
      entry: new Proxy(edit.spans[0]!.entry, {
        get(target, prop, receiver) {
          if (prop === "play") ++oldPlayReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const oldName = (): string | null => oldSpan.entry.play ? oldSpan.entry.entryId : null;
    let singleReads = 0;
    const single = {
      ...edit.spans[0]!,
      entry: new Proxy(edit.spans[0]!.entry, {
        get(target, prop, receiver) {
          if (prop === "play") ++singleReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    for (let i: number = 0; i < frameCount; ++i) {
      const t = edit.boundaries.get(i) ?? frameTime(i, oldRate);
      const id = pictureIdentity([single], t, false, []);
      assert.deepEqual(id, {
        live: oldName(), shown: oldName(), weights: [1], windows: [null], transition: null,
      });
      assert.equal(scheduled.value.frames[i]!.live, id.live);
      assert.equal(scheduled.value.frames[i]!.shown, id.shown);
      assert.equal(scheduled.value.frames[i]!.transition, id.transition);
      assert.equal(scheduled.value.frames[i]!.entries.length, 1);
    }
    assert.ok(oldRateReads >= 2 * (frameCount - 1), `oldRateReads=${oldRateReads}`);
    assert.equal(oldPlayReads, 2 * frameCount);
    assert.equal(singleReads, frameCount);
    assert.ok(oldPlayReads > optimizedBound,
      `oldPlayReads=${oldPlayReads} must exceed the optimized bound ${optimizedBound} for N=${frameCount}`);
    // The previous ordinary frame path also had to publish its source.
    for (const frame of scheduled.value.frames) {
      const source = oldSpan.entry.play;
      assert.ok(source);
      assert.equal(frame.sources[0]!.shotId, source.shotId);
    }
    assert.ok(oldPlayReads >= 3 * frameCount);
  }

  // 2. 30000/1001 edit with an off-grid cut, a gap, and a crossDissolve transition preserves every frame bit-for-bit.
  const mixedSeq: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "mixed-ntsc",
    type: "sequence",
    name: null,
    rate: { numerator: 30_000, denominator: 1001 },
    entries: [
      {
        id: "play-a",
        type: "play",
        shot: { type: "reference", target: "shot", id: "a" },
        trim: { type: "seconds", start: 0, duration: 0.25 },
        playbackRate: 1,
        transition: null,
      },
      {
        id: "gap-0",
        type: "gap",
        frames: 5,
        filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
      },
      {
        id: "play-b",
        type: "play",
        shot: { type: "reference", target: "shot", id: "b" },
        trim: { type: "seconds", start: 0.5, duration: 0.3 },
        playbackRate: 1,
        transition: { kind: "crossDissolve", inOffset: 0.05, outOffset: 0.05 },
      },
      {
        id: "play-c",
        type: "play",
        shot: { type: "reference", target: "shot", id: "c" },
        trim: { type: "seconds", start: 0.5, duration: 0.3 },
        playbackRate: 1,
        transition: null,
      },
    ],
  };
  const mixedEdit = layoutEdit(
    mixedSeq,
    new Map([
      ["play-a", range],
      ["play-b", range],
      ["play-c", range],
    ]),
  );
  assert.ok(mixedEdit.success);
  const mixedSched = scheduleEdit(mixedEdit.value);
  assert.ok(mixedSched.success);
  assert.ok(mixedSched.value.frames.some((f) => f.live === null && f.sources.length === 0));
  assert.ok(mixedSched.value.frames.some((f) => f.transition?.kind === "crossDissolve"));
  assert.deepEqual(mixedSched.value.rate, { numerator: 30_000, denominator: 1001 });
  // Repeated scheduleEdit on the same edit returns identical output.
  assert.deepEqual(scheduleEdit(mixedEdit.value), mixedSched);

  // 3. Held matte keys return the original matte array without copying (0 vertex reads),
  //    while interior interpolation between two equal-length keys interpolates every vertex exactly.
  for (const vertexCount of [8, 16]) {
    let matteReads: number = 0;
    const rawMatteA = Array.from({ length: vertexCount }, (_, i) => ({
      x: i / vertexCount,
      y: (i % 3) * 0.25,
    }));
    const rawMatteB = Array.from({ length: vertexCount }, (_, i) => ({
      x: 1 - i / vertexCount,
      y: 0.5 + (i % 2) * 0.25,
    }));
    const trackedMatteA = new Proxy(rawMatteA, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++matteReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const keys = [
      { at: 1, weight: 0.5, matte: trackedMatteA },
      { at: 3, weight: 0.9, matte: rawMatteB },
    ];
    // Before first key, exact first key, and exact last key hold the matte directly with 0 vertex reads.
    for (const sec of [0.25, 1]) {
      matteReads = 0;
      const sample = layerCover({ start: exactSeconds(0), weights: keys }, exactSeconds(sec));
      assert.equal(sample.window?.matte, trackedMatteA);
      assert.equal(matteReads, 0, `held matte copied ${matteReads} vertices at t=${sec}`);
    }
    const afterLast = layerCover({ start: exactSeconds(0), weights: keys }, exactSeconds(4));
    assert.equal(afterLast.window?.matte, rawMatteB);

    // Positive control: interior midpoint t=2 (share=0.5) reads all vertices and interpolates exactly.
    matteReads = 0;
    const mid = layerCover({ start: exactSeconds(0), weights: keys }, exactSeconds(2));
    assert.equal(matteReads, vertexCount);
    assert.notEqual(mid.window?.matte, trackedMatteA);
    assert.equal(mid.window?.matte?.length, vertexCount);
    for (let i: number = 0; i < vertexCount; ++i) {
      assert.ok(Object.is(mid.window!.matte![i]!.x, 0.5 * rawMatteA[i]!.x + 0.5 * rawMatteB[i]!.x));
      assert.ok(Object.is(mid.window!.matte![i]!.y, 0.5 * rawMatteA[i]!.y + 0.5 * rawMatteB[i]!.y));
    }
  }
});

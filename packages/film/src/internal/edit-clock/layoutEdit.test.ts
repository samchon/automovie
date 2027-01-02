import type { IAutoMovieCompilerQueryContext, IAutoMovieSequence, IAutoMovieSequenceShot } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { refuse } from "../diagnostics/refuse";
import { ProductionReader } from "../reader/ProductionReader";
import { editInstant } from "../reader/editInstant";
import type { ISourceRange } from "./ISourceRange";
import { activeLayers } from "./activeLayers";
import { activeSpans } from "./activeSpans";
import { exactSeconds } from "./exactSeconds";
import { layerCover } from "./layerCover";
import { layoutEdit } from "./layoutEdit";
import { localTime } from "./localTime";
import { orderTime } from "./orderTime";
import { scheduleEdit } from "./scheduleEdit";
import { subtractTime } from "./subtractTime";

const play: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot> = {
  id: "a", type: "play", shot: { type: "reference", target: "shot", id: "s" },
  trim: { type: "seconds", start: 1, duration: 2 }, playbackRate: 2, transition: null,
};
const edit: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
  id: "seq", type: "sequence", name: null, rate: { numerator: 4, denominator: 1 },
  entries: [play, { ...play, id: "b", playbackRate: 0.5,
    trim: { type: "seconds", start: 0.5, duration: 1.75 } }],
};
const range: ISourceRange = { start: exactSeconds(3), end: exactSeconds(7), events: [] };
const sources: Map<string, ISourceRange> = new Map([["a", range], ["b", range]]);

test("joined layer clips charge their shared cut once and exclude a rejected clip", () => {
  const clips = [0, 1, 9].map((start) => ({
    id: "clip" + start,
    shot: { type: "reference", target: "shot", id: play.shot.id } as const,
    trim: { type: "seconds" as const, start: 0, duration: 1 },
    start, playbackRate: 1,
  }));
  const input = { ...edit, layers: [{ id: "above", clips }] };
  const ranges = new Map([...sources, ...clips.map(({ id }) => [id, range] as const)]);
  const work = { operations: 0, occurrences: 0, boundaries: 0, dependencies: 0 };
  const result = layoutEdit(input, ranges, undefined, (key, count = 1) => { work[key] += count; });
  assert.deepEqual(result, layoutEdit(input, ranges));
  assert.ok(!result.success && result.value !== null);
  assert.equal(result.value.layers.length, 2);
  assert.deepEqual(work, { operations: 5, occurrences: 4, boundaries: 6, dependencies: 0 });
});

test("keeps the exact off-grid layer cut and repairs only a real overlap", (): void => {
  const cut = { n: 1n, d: 3n };
  const edge = 1 / 3;
  const clip = {
    shot: { type: "reference", target: "shot", id: play.shot.id },
    trim: { type: "seconds", start: 0, duration: 1 },
  } as const;
  function lay(start: number): ReturnType<typeof layoutEdit> {
    return layoutEdit({ ...edit, rate: { numerator: 24000, denominator: 1001 },
      layers: [{ id: "titles", clips: [
        { ...clip, id: "first", start: 0, playbackRate: 3 },
        { ...clip, id: "next", start, playbackRate: 1 },
      ] }],
    }, new Map([...sources, ["first", range], ["next", range]]));
  }
  const joined = lay(edge);
  assert.ok(joined.success);
  const value = joined.value;
  const time = editInstant(value, edge);
  assert.deepEqual(time, cut);
  assert.deepEqual(activeLayers(value, time, true).map((span) => span.entry.entryId), ["first"]);
  assert.deepEqual(activeLayers(value, time, false).map((span) => span.entry.entryId), ["next"]);
  assert.deepEqual(localTime(value.layers[1]!, time), exactSeconds(0));
  for (const side of [-1, 1]) {
    const neighbour = editInstant(value, edge + side * Number.EPSILON / 4);
    assert.ok(orderTime(neighbour, cut) * BigInt(side) > 0n);
  }
  const moved = lay(0.2);
  assert.ok(!moved.success && moved.value);
  assert.deepEqual(moved.errors.map((error) => error.segments), [["layers", 0, "clips", 1, "start"]]);
  assert.deepEqual(localTime(moved.value.layers[1]!, editInstant(moved.value, edge)),
    subtractTime(cut, exactSeconds(0.2)));
  assert.deepEqual(lay(edge), joined);
});

test("locates each missing shot once without concatenating diagnostic roots", (): void => {
  const missing: ReturnType<typeof refuse> = refuse("film.bind", "edit", ["id"], "s",
    "One declared shot", "The shot is absent.", "Choose an available shot.");
  const sdk = { ...missing, errors: [{ ...missing.errors[0]!, path: "$.id", iterations: [3],
    feasible: { kind: "alternatives" as const, values: ["available"] } }] };
  const invalid: ReturnType<typeof refuse> = refuse("film.bind", "edit", ["events", 1, "id"], "x",
    "A unique event", "The event is repeated.", "Rename the event.");
  const result: ReturnType<typeof layoutEdit> = layoutEdit(edit, new Map(),
    new Map<number, typeof missing>([[0, sdk], [1, invalid]]));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => [error.path, error.segments]), [
    ["$input.entries[0].shot.id", ["entries", 0, "shot", "id"]],
    ["$input.entries[1].shot.events[1].id", ["entries", 1, "shot", "events", 1, "id"]],
  ]);
  assert.deepEqual(result.errors[0]?.feasible, { kind: "alternatives", values: ["available"] });
  assert.deepEqual(result.errors[0]?.iterations, [3]);
  assert.equal(sdk.errors[0]!.path, "$.id");
});

test("keeps both sides of a cut and repeated source coordinates distinct", (): void => {
  const result: ReturnType<typeof layoutEdit> = layoutEdit(edit, sources);
  assert.ok(result.success);
  assert.equal(result.value.display.duration, 4.5);
  assert.equal(activeSpans(result.value, exactSeconds(1), true)[0]?.entry.entryId, "a");
  assert.equal(activeSpans(result.value, exactSeconds(1), false)[0]?.entry.entryId, "b");
  const d = 1n << 80n;
  for (const delta of [-1n, 0n, 1n]) {
    const at = { n: d + delta, d };
    assert.equal(Number(at.n) / Number(d), 1);
    for (const left of [true, false])
      assert.deepEqual(activeSpans(result.value, at, left).map((span) => span.entry.entryId),
        [delta < 0n || (left && delta === 0n) ? "a" : "b"]);
  }
  const schedule: ReturnType<typeof scheduleEdit> = scheduleEdit(result.value);
  assert.ok(schedule.success);
  assert.equal(schedule.value.frames.length, 18);
  assert.deepEqual(schedule.value.frames[4]?.sources, [
    { entryId: "b", shotId: "s", shotSecond: 0.5, filmSecond: 3.5 },
  ]);
  assert.equal(schedule.value.frames[5]?.sources[0]?.shotSecond, 0.625);
});

test("extends both trims for a dissolve without extending the edit", (): void => {
  const first: typeof play = { ...play, transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.5 } };
  const result: ReturnType<typeof layoutEdit> = layoutEdit({ ...edit, entries: [first, edit.entries[1]!] }, sources);
  assert.ok(result.success);
  assert.equal(result.value.display.duration, 4.5);
  assert.equal(result.value.display.entries[0]?.play?.trim.end, 4);
  assert.equal(result.value.display.entries[1]?.play?.trim.start, 0.375);
  assert.equal(activeSpans(result.value, exactSeconds(0.75), false).length, 2);
  assert.equal(activeSpans(result.value, exactSeconds(1.5), false).length, 1);
  assert.deepEqual(scheduleEdit(result.value).value?.deliveredCut.map((row) => row.liveFrames), [[0, 4], [4, 18]]);
});

test("joins two plays by a hard cut where their sources cannot fill the transition", (): void => {
  for (const offset of [0.75, 1.25]) {
    const cut: ReturnType<typeof layoutEdit> = layoutEdit({ ...edit, entries: [
      { ...play, transition: { kind: "fade", inOffset: offset, outOffset: offset } }, edit.entries[1]!,
    ] }, sources);
    assert.ok(!cut.success && cut.value);
    assert.deepEqual(cut.errors.map((error) => error.segments), [["entries", 0, "transition"]]);
    assert.equal(cut.value.display.duration, 4.5);
    assert.equal(activeSpans(cut.value, exactSeconds(1), false).length, 1);
  }
});

test("asks a transition again when the one after it is gone", (): void => {
  // The second play lasts 1 s. With the handle of 0.25 s after it the first blend of 1.1 s fits.
  const chain = (inOffset: number): ReturnType<typeof layoutEdit> => {
    const three: typeof edit = overlapping({ kind: "crossDissolve", inOffset, outOffset: 0.25 });
    const [a, ...rest] = three.entries as (typeof play)[];
    return layoutEdit({ ...three, entries: [
      { ...a!, transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 1.1 } }, ...rest,
    ] }, new Map([...sources, ["c", range]]));
  };
  assert.ok(chain(0.1).success);
  const cut: ReturnType<typeof layoutEdit> = chain(1.5);
  assert.ok(!cut.success && cut.value);
  assert.deepEqual(cut.errors.map((error) => error.segments), [["entries", 1, "transition"], ["entries", 0, "transition"]]);
  assert.deepEqual(cut.value.display.entries.map((entry) => entry.play?.transition), [null, null, null]);
});

test("plays the rest of an edit whose other entries have no length, no shot or an id twice", (): void => {
  const filler = { r: 0, g: 0, b: 0, a: 1, hex: null };
  const result: ReturnType<typeof layoutEdit> = layoutEdit({ ...edit, entries: [
    { type: "gap", id: "none", frames: 0, filler }, { ...play, playbackRate: 0 }, { ...play, id: "lost" },
    play, { type: "gap", id: "part", frames: 2.4, filler },
  ] }, sources);
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map((error) => error.segments), [["entries", 0, "frames"], ["entries", 1, "playbackRate"],
    ["entries", 2, "shot"], ["entries", 3, "id"], ["entries", 4, "frames"]]);
  // Two seconds of the shot at its own speed, then two frames of a quarter of a second.
  assert.deepEqual(result.value.display.entries.map(({ entryId, start, end }) => [entryId, start, end]), [["a", 0, 2], ["part", 2, 2.5]]);
  assert.deepEqual(result.value.spans.map(({ index }): number => index), [1, 4]);
});

/** Three plays of one second each, whose two blends overlap from 1.25 to 1.75 s. */
function overlapping(second: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequenceShot>["transition"]): typeof edit {
  const one: typeof play = { ...play, playbackRate: 1, trim: { type: "seconds", start: 1, duration: 1 } };
  return { ...edit, entries: [
    { ...one, transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.75 } },
    { ...one, id: "b", transition: second },
    { ...one, id: "c" },
  ] };
}

test("mixes three pictures where two dissolves overlap, and their weights add up to one", (): void => {
  const result: ReturnType<typeof layoutEdit> = layoutEdit(
    overlapping({ kind: "crossDissolve", inOffset: 0.75, outOffset: 0.25 }), new Map([...sources, ["c", range]]));
  assert.ok(result.success);
  const frames = scheduleEdit(result.value).value!.frames;
  assert.deepEqual(frames.map(({ entries }): number => entries.length), [1, 1, 1, 2, 2, 3, 3, 2, 2, 1, 1, 1]);
  // The first dissolve is at 3/4 and the second at 1/4 of its overlap.
  const { entries, weights, live, shown, transition } = frames[6]!;
  assert.deepEqual({ entries, weights, live, shown, transition },
    { entries: ["a", "b", "c"], weights: [0.1875, 0.5625, 0.25], live: "b", shown: "b", transition: null });
  for (const frame of frames)
    if (frame.weights) assert.equal(frame.weights.reduce((sum: number, one: number): number => sum + one, 0), 1);
  assert.deepEqual(frames[4]!.transition, { kind: "crossDissolve", progress: 0.25 });
  assert.equal(frames[4]!.weights, undefined);
});

test("takes the weights of a blend from its curve, and those of its kind for a curve that leaves the overlap", (): void => {
  const all: Map<string, ISourceRange> = new Map([...sources, ["c", range]]);
  function curved(curve: readonly { at: number; outgoing: number; incoming: number }[]): ReturnType<typeof layoutEdit> {
    return layoutEdit(overlapping({ kind: "fade", inOffset: 0.75, outOffset: 0.25, curve }), all);
  }
  const result: ReturnType<typeof layoutEdit> = curved([
    { at: 0, outgoing: 1, incoming: 0 }, { at: 0.5, outgoing: 0, incoming: 0.5 }, { at: 1, outgoing: 0, incoming: 1 },
  ]);
  assert.ok(result.success);
  // A quarter through the overlap: half of the mix under it, and a quarter of its own picture.
  assert.deepEqual(scheduleEdit(result.value).value!.frames[6]!.weights, [0.125, 0.375, 0.25]);
  for (const keys of [
    [{ at: 0, outgoing: 1, incoming: 0 }],
    [{ at: 0, outgoing: 1, incoming: 0 }, { at: 0.9, outgoing: 0, incoming: 1 }],
    [{ at: 0, outgoing: 1, incoming: 0.1 }, { at: 1, outgoing: 0, incoming: 1 }],
    [{ at: 0, outgoing: 1, incoming: 0 }, { at: 0, outgoing: 0, incoming: 0 }, { at: 1, outgoing: 0, incoming: 1 }],
  ]) {
    const plain: ReturnType<typeof layoutEdit> = curved(keys);
    assert.ok(!plain.success && plain.value);
    assert.deepEqual(plain.errors.map((error) => error.segments), [["entries", 1, "transition"]]);
    assert.deepEqual(plain.value.display.entries[1]!.play!.transition, { kind: "fade", inOffset: 0.75, outOffset: 0.25 });
  }
});

test("lays clips over plays and gaps by their weights without changing the length of the film", (): void => {
  const clip = { id: "over", shot: { type: "reference", target: "shot", id: "s" }, trim: { type: "seconds", start: 1, duration: 1 },
    playbackRate: 1, start: 0.5, weights: [{ at: 0, weight: 0 }, { at: 0.5, weight: 0.5 }] } as const;
  const one: typeof play = { ...play, playbackRate: 1, trim: { type: "seconds", start: 1, duration: 1 } };
  const base: typeof edit = { ...edit, entries: [one,
    { type: "gap", id: "black", frames: 4, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }] };
  const all: Map<string, ISourceRange> = new Map([...sources, ["over", range]]);
  const result: ReturnType<typeof layoutEdit> = layoutEdit({ ...base, layers: [{ id: "top", clips: [clip] }] }, all);
  assert.ok(result.success);
  assert.equal(result.value.display.duration, 2);
  assert.deepEqual(result.value.display.layers?.map(({ id, clips }) => [id, clips.map(({ start, end, weights }) => [start, end, weights])]),
    [["top", [[0.5, 1.5, clip.weights]]]]);
  const frames = scheduleEdit(result.value).value!.frames;
  assert.deepEqual(frames.map(({ live, shown, weights }) => [live, shown, weights]), [
    ["a", "a", undefined], ["a", "a", undefined], ["a", "a", [1, 0]], ["a", "a", [0.75, 0.25]],
    [null, "over", [0.5, 0.5]], [null, "over", [0.5, 0.5]], [null, null, undefined], [null, null, undefined],
  ]);
  assert.deepEqual(frames[5]!.sources, [{ entryId: "over", shotId: "s", shotSecond: 1.75, filmSecond: 4.75 }]);
  // Without layers the display keeps its form.
  assert.equal(layoutEdit(base, all).value?.display.layers, undefined);
  // Each faulty clip keeps the part that has a place in the film.
  for (const [bad, field, laid] of [
    [{ ...clip, id: "a" }, "id", []], [{ ...clip, start: 2 }, "start", []], [{ ...clip, start: 1.5 }, "trim", [[1.5, 2]]],
    [{ ...clip, playbackRate: 0 }, "playbackRate", [[0.5, 1.5]]],
    [{ ...clip, weights: [{ at: 0, weight: 2 }] }, "weights", [[0.5, 1.5]]],
  ] as const) {
    const faulty: ReturnType<typeof layoutEdit> = layoutEdit({ ...base, layers: [{ id: "top", clips: [bad] }] }, all);
    assert.ok(!faulty.success && faulty.value);
    assert.deepEqual(faulty.errors.map((error) => error.segments), [["layers", 0, "clips", 0, field]]);
    assert.deepEqual(faulty.value.layers.map(({ entry }) => [entry.start, entry.end]), laid);
    if (field === "weights") assert.deepEqual(faulty.value.layers[0]!.weights, [{ at: 0, weight: 1 }]);
  }
});

test("keeps the weights under a clip that lies in a window, and shows what takes most of the picture", (): void => {
  const half = { left: 0.5, top: 0, right: 1, bottom: 1 } as const;
  const clip = { id: "over", shot: { type: "reference", target: "shot", id: "s" }, trim: { type: "seconds", start: 1, duration: 1 },
    playbackRate: 1, start: 0, weights: [{ at: 0, weight: 0.8 }, { at: 0.5, weight: 0.8, place: half }] } as const;
  const one: typeof play = { ...play, playbackRate: 1, trim: { type: "seconds", start: 1, duration: 1 } };
  const result: ReturnType<typeof layoutEdit> = layoutEdit(
    { ...edit, entries: [one], layers: [{ id: "top", clips: [clip] }] }, new Map([...sources, ["over", range]]));
  assert.ok(result.success);
  const layer = result.value.layers[0]!;
  assert.equal(layerCover(layer, { n: 0n, d: 1n }).window!.place.left, 0);
  assert.equal(layerCover(layer, { n: 1n, d: 4n }).window!.place.left, 0.25);
  assert.deepEqual(layerCover(layer, { n: 1n, d: 1n }).window,
    { cover: 0.8, crop: { left: 0, top: 0, right: 1, bottom: 1 }, place: half, matte: null });
  // Four fifths of the whole picture, and of its half: 0.8 is more than 0.2, and 0.4 is less than 0.6.
  assert.deepEqual(scheduleEdit(result.value).value!.frames.map(({ shown, weights }) => [shown, weights]),
    [["over", [1, 0.8]], ["over", [1, 0.8]], ["a", [1, 0.8]], ["a", [1, 0.8]]]);
});

test("projects each occurrence through its own handles and preserves the clipped witness clock", (): void => {
  const sequence: typeof edit = { ...edit, entries: [
    { ...play, transition: { kind: "crossDissolve", inOffset: 0.25, outOffset: 0.5 } },
    edit.entries[1]!,
  ] };
  const result = layoutEdit(sequence, sources);
  assert.ok(result.success);
  const reader: ProductionReader = new ProductionReader({ sequence, edit: result.value, bindings: new Map() }, new Map(), []);
  assert.deepEqual(reader.project("a", { start: 3, end: 7 }).value, {
    start: 0, end: 1.5, source: { start: 4, end: 7 }, endInclusive: false,
  });
  assert.deepEqual(reader.project("b", { start: 3, end: 7 }).value, {
    start: 0.75, end: 4.5, source: { start: 3.375, end: 5.25 }, endInclusive: true,
  });
  const release = { start: 3.5, end: 4.1 };
  const visible = reader.project("b", release);
  assert.ok(visible.success && visible.value);
  assert.equal(visible.value.start, 1);
  assert.equal(visible.value.end, 1 + (release.end - 3.5) * 2);
  assert.equal(visible.value.endInclusive, false);
  assert.deepEqual(visible.value.source, release);
  release.end = 4;
  assert.equal(visible.value.source.end, 4.1);
  assert.deepEqual(reader.project("b", { start: 5.25, end: 6 }), { success: true, value: null });
  assert.ok(!reader.project("a", { start: 5, end: 4 }).success);
  assert.ok(!reader.project("missing", release).success);
});

test("preserves exact NTSC gaps and refuses unaddressable schedules separately", (): void => {
  for (const frames of [9, 2 ** 32]) {
    const result: ReturnType<typeof layoutEdit> = layoutEdit({
      ...edit, rate: { numerator: 24000, denominator: 1001 },
      entries: [{ type: "gap", id: "black", frames, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } }],
    }, sources);
    assert.ok(result.success);
    assert.equal(result.value.count, frames);
    const reader: ProductionReader = new ProductionReader({ sequence: edit, edit: result.value, bindings: new Map() }, new Map(), []);
    assert.ok(!reader.project("black", { start: 0, end: 1 }).success);
    const schedule: ReturnType<typeof scheduleEdit> = scheduleEdit(result.value);
    assert.equal(schedule.success, frames === 9);
    if (schedule.success) {
      assert.equal(schedule.value.terminal, 9009 / 24000);
      assert.deepEqual(schedule.value.frames[8]?.sources, []);
    }
  }
});

test("restores the unique whole-frame opening for either NTSC spelling", (): void => {
  const fps: number = 24000 / 1001;
  for (const duration of [9 / fps, 9009 / 24000, 9.5 / fps]) {
    const result: ReturnType<typeof layoutEdit> = layoutEdit({
      ...edit, rate: { numerator: 24000, denominator: 1001 },
      entries: [{ ...play, playbackRate: 1, trim: { type: "seconds", start: 0, duration } },
        { ...play, id: "b", playbackRate: 1, trim: null }],
    }, sources);
    assert.ok(result.success);
    const frame = scheduleEdit(result.value).value?.frames[9];
    assert.equal(frame?.live, duration === 9.5 / fps ? "a" : "b");
    if (duration !== 9.5 / fps) {
      assert.equal(frame?.productionSecond, duration);
      assert.equal(frame?.sources[0]?.shotSecond, 0);
    }
  }
});

test("delivered ranges keep gaps and entries with no central encoded frame", (): void => {
  const result: ReturnType<typeof layoutEdit> = layoutEdit({ ...edit, entries: [
    { ...play, trim: { type: "seconds", start: 0, duration: 0.125 } },
    { ...play, id: "b", trim: { type: "seconds", start: 0, duration: 0.125 } },
    { type: "gap", id: "black", frames: 2, filler: { r: 0, g: 0, b: 0, a: 1, hex: null } },
  ] }, sources);
  assert.ok(result.success);
  assert.deepEqual(scheduleEdit(result.value).value?.deliveredCut.map((row) => [row.type, row.liveFrames]),
    [["play", [0, 1]], ["play", [1, 1]], ["gap", [1, 3]]]);
});

test("activeLayers with precomputed layerRuns matches linear scan across multi-layer boundaries", (): void => {
  const basePlay: typeof play = {
    ...play,
    playbackRate: 1,
    trim: { type: "seconds", start: 0, duration: 4 },
  };
  const clipA = {
    id: "l1a",
    shot: { type: "reference", target: "shot", id: "s" },
    trim: { type: "seconds", start: 0, duration: 1 },
    playbackRate: 1,
    start: 0,
  } as const;
  const clipB = {
    id: "l1b",
    shot: { type: "reference", target: "shot", id: "s" },
    trim: { type: "seconds", start: 0, duration: 1 },
    playbackRate: 1,
    start: 2,
  } as const;
  const clipC = {
    id: "l2a",
    shot: { type: "reference", target: "shot", id: "s" },
    trim: { type: "seconds", start: 0, duration: 2 },
    playbackRate: 1,
    start: 1,
  } as const;
  const result = layoutEdit(
    {
      ...edit,
      entries: [basePlay],
      layers: [
        { id: "bottom", clips: [clipA, clipB] },
        { id: "top", clips: [clipC] },
      ],
    },
    new Map([
      ...sources,
      ["l1a", range],
      ["l1b", range],
      ["l2a", range],
    ]),
  );
  assert.ok(result.success);
  assert.ok(result.value.layerRuns && result.value.layerRuns.length === 2);
  // Fractions separated by one unit in 2^80 round to the same display second.
  // Each singleton run needs exactly one end comparison, even at the cut.
  const denominator = 1n << 80n;
  for (const count of [8, 16]) {
    let reads = 0;
    const clips = Array.from({ length: count }, () => ({
      ...result.value.layers[0]!,
      start: { n: 0n, d: 1n },
      get end() {
        ++reads;
        return { n: 1n, d: 1n };
      },
    }));
    const indexed = { layers: clips, layerRuns: clips.map((clip) => [clip]) };
    for (const delta of [1n, 0n, -1n, 0n]) {
      const time = { n: denominator + delta, d: denominator };
      for (const left of [true, false]) {
        reads = 0;
        const found = activeLayers(indexed, time, left);
        assert.ok(reads <= count);
        const included = delta < 0n || (left && delta === 0n);
        assert.equal(found.length, included ? count : 0);
        found.forEach((clip, index) => assert.equal(clip, clips[index]));
        if (included) {
          for (const clip of found) {
            const end = clip.end;
            const difference = time.n * end.d - end.n * time.d;
            assert.ok(left ? difference <= 0n : difference < 0n);
          }
          assert.ok(reads > count, "rechecking every accepted end exceeds the lookup bound");
        }
      }
    }
  }
  const bare = { layers: result.value.layers };
  for (const seconds of [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]) {
    const t = exactSeconds(seconds);
    for (const left of [false, true]) {
      assert.deepEqual(
        activeLayers(result.value, t, left).map((s) => s.entry.entryId),
        activeLayers(bare, t, left).map((s) => s.entry.entryId),
        `mismatch at t=${seconds} left=${left}`,
      );
    }
  }
});

test("skips inactive layer runs past the global layer bounds in constant edge checks", (): void => {
  for (const count of [8, 16]) {
    const basePlay: typeof play = {
      ...play,
      playbackRate: 1,
      trim: { type: "seconds", start: 0, duration: 4 },
    };
    const layerInputs = Array.from({ length: count }, (_, i) => ({
      id: `layer-${i}`,
      clips: [{
        id: `clip-${i}`,
        shot: { type: "reference" as const, target: "shot" as const, id: "s" },
        trim: { type: "seconds" as const, start: 0, duration: 1 },
        playbackRate: 1,
        start: 1,
      }],
    }));
    const clipSources = new Map([
      ...sources,
      ...Array.from({ length: count }, (_, i): [string, typeof range] => [`clip-${i}`, range]),
    ]);
    const laid = layoutEdit({ ...edit, entries: [basePlay], layers: layerInputs }, clipSources);
    assert.ok(laid.success);
    assert.equal(laid.value.layerRuns?.length, count);

    let runAccesses: number = 0;
    const trackedRuns = new Proxy(laid.value.layerRuns!, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++runAccesses;
        return Reflect.get(target, prop, receiver);
      },
    });
    const trackedEdit = { ...laid.value, layerRuns: trackedRuns };

    // Before earliest start and at/after latest end: zero run probes.
    for (const [sec, left] of [[0.5, false], [1, true], [2, false], [3, false], [3.5, true]] as const) {
      assert.deepEqual(activeLayers(trackedEdit, exactSeconds(sec), left), []);
    }
    assert.equal(runAccesses, 0);

    // Positive control: inside [1, 2) and at exact left limit of 2, all N layers activate in declared order.
    const expectedIds: string[] = Array.from({ length: count }, (_, i) => `clip-${i}`);
    assert.deepEqual(
      activeLayers(trackedEdit, exactSeconds(1.5), false).map((s) => s.entry.entryId),
      expectedIds,
    );
    assert.deepEqual(
      activeLayers(trackedEdit, exactSeconds(2), true).map((s) => s.entry.entryId),
      expectedIds,
    );
    assert.equal(runAccesses, 2 * count);
  }
});

test("rejects internal layer gaps in O(log U) with zero run probes and matches linear scan on shuffled fractional cuts", (): void => {
  for (const count of [8, 16]) {
    const basePlay: typeof play = {
      ...play,
      playbackRate: 1,
      trim: { type: "seconds", start: 0, duration: 4 },
    };
    const layerInputs = Array.from({ length: count }, (_, i) => ({
      id: `layer-${i}`,
      clips: [
        {
          id: `clip-${i}-a`,
          shot: { type: "reference" as const, target: "shot" as const, id: "s" },
          trim: { type: "seconds" as const, start: 0, duration: 1 },
          playbackRate: 1,
          start: 0,
        },
        {
          id: `clip-${i}-b`,
          shot: { type: "reference" as const, target: "shot" as const, id: "s" },
          trim: { type: "seconds" as const, start: 0, duration: 1 },
          playbackRate: 1,
          start: 2,
        },
      ],
    }));
    const clipSources = new Map([
      ...sources,
      ...layerInputs.flatMap((layer) =>
        layer.clips.map((clip): [string, typeof range] => [clip.id, range]),
      ),
    ]);
    const laid = layoutEdit({ ...edit, entries: [basePlay], layers: layerInputs }, clipSources);
    assert.ok(laid.success);
    assert.equal(laid.value.layerRuns?.length, count);

    let runAccesses: number = 0;
    const trackedRuns = new Proxy(laid.value.layerRuns!, {
      get(target, prop, receiver): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++runAccesses;
        return Reflect.get(target, prop, receiver);
      },
    });
    const trackedEdit = { ...laid.value, layerRuns: trackedRuns };

    // Internal gap [1, 2): exact right limit at 1, interior 1.5 (both sides), and left limit at 2 need zero run probes.
    for (const [sec, left] of [[1, false], [1.5, false], [1.5, true], [2, true]] as const) {
      assert.deepEqual(activeLayers(trackedEdit, exactSeconds(sec), left), []);
    }
    assert.equal(runAccesses, 0);

    // Positive control: active instants on either side of the internal gap match bare linear scan.
    const bare = { layers: laid.value.layers };
    for (const t of [
      { n: 1n, d: 3n },
      { n: 1n, d: 1n },
      { n: 7n, d: 3n },
      { n: 5n, d: 2n },
      { n: 3n, d: 1n },
      { n: 11n, d: 6n },
      { n: 5n, d: 6n },
    ]) {
      for (const left of [false, true]) {
        assert.deepEqual(
          activeLayers(trackedEdit, t, left).map((s) => s.entry.entryId),
          activeLayers(bare, t, left).map((s) => s.entry.entryId),
        );
      }
    }
    assert.ok(runAccesses > 0);
  }
});

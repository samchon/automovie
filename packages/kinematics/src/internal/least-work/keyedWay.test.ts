import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReplay } from "../span-recalling/IReplay";
import type { IBaseKey } from "./IBaseKey";
import { foldCurve } from "./foldCurve";
import { keyedWay } from "./keyedWay";
import { writeKeyed } from "./writeKeyed";

const key = (second: number, value = second, rate: number | null = 0): IBaseKey =>
  ({ second, value: [value], rate: rate === null ? null : [rate] });

test.each([8, 16])("a keyed replay fits %i short spans without shifting the held piece", (count) => {
  const h = 1e-110;
  const knots = Array.from({ length: count + 1 }, (_, index) => ({
    second: index * h, value: [index % 2], rate: [0],
  }));
  const fit = { tolerance: 0.001, unsupported: () => assert.fail("representable quadratic fit") };
  const first = writeKeyed([]);
  const original = first.write("short", "scalar", knots, fit);
  assert.ok(original.coefficients.every(Number.isFinite));
  assert.ok(original.times.length > count + 1 && original.times.length <= 32 * count + 1);
  const next = writeKeyed(first.finish());
  const extended = [...knots, { second: 2, value: [0], rate: [0] }];
  const changed = next.write("short", "scalar", extended, fit);
  assert.deepEqual(changed, writeKeyed([]).write("short", "scalar", extended, fit));
  assert.deepEqual(changed.times.slice(-2), Float64Array.of(count * h, 2));
  assert.deepEqual(changed.coefficients.slice(-4), new Float64Array(4));
  assert.equal(writeKeyed(next.finish()).write("short", "scalar", extended, fit), changed);
});

test("an unrepresentable keyed span reports its interval again on replay", () => {
  const knots = [0, 1e-200].map((second, index) => ({ second, value: [index], rate: [0] }));
  const missed: number[][] = [];
  const fit = { tolerance: 0.001, unsupported: (a: number, b: number) => { missed.push([a, b]); } };
  const first = writeKeyed([]);
  const original = first.write("tiny", "scalar", knots, fit);
  assert.deepEqual(original.coefficients, new Float64Array(4));
  assert.deepEqual(writeKeyed(first.finish()).write("tiny", "scalar", knots, fit), original);
  assert.deepEqual(missed, [[0, 1e-200], [0, 1e-200]]);
});

test("only the changed pieces and those whose adjacent rates changed are written again", () => {
  const fixed = [key(0), key(1), key(2), key(3), key(4)];
  const edit = (before: readonly IBaseKey[], after: readonly IBaseKey[], copied: readonly number[]) => {
    const curves = writeKeyed([]);
    const original = keyedWay("scalar", before, [0], curves.write);
    const previous = curves.finish()[0]!;
    const reads: number[] = [];
    const values = previous.curve.coefficients;
    const watched = new Proxy(values, {
      get(target, field) {
        if (field === "subarray") return (start: number, end: number) => {
          reads.push(start / 4);
          return target.subarray(start, end);
        };
        return Reflect.get(target, field, target);
      },
    });
    const next = writeKeyed([{ ...previous, curve: { ...previous.curve, coefficients: watched } }]);
    const changed = keyedWay("scalar", after, [0], next.write);
    assert.deepEqual(reads, copied);
    assert.deepEqual(changed, keyedWay("scalar", after, [0]));
    assert.deepEqual(keyedWay("scalar", before, [0], writeKeyed(next.finish()).write), original);
    const same = keyedWay("scalar", after, [0], writeKeyed(next.finish()).write);
    assert.equal(same.way, changed.way);
  };
  const replaceMiddle = (keys: readonly IBaseKey[], middle: IBaseKey): IBaseKey[] =>
    keys.map((one, index) => index === 2 ? middle : one);
  edit(fixed, replaceMiddle(fixed, key(2, 2.25)), [0, 3]);
  edit(fixed, replaceMiddle(fixed, key(2, 2, -0)), [0, 3]);
  edit(fixed, replaceMiddle(fixed, key(2.25)), [0, 3]);
  const added = [...fixed.slice(0, 2), key(1.5), ...fixed.slice(2)];
  edit(fixed, added, [0, 2, 3]);
  edit(added, fixed, [0, 3, 4]);
  const order = writeKeyed([]);
  const right = keyedWay("scalar", fixed, [0], order.write, "right");
  const both = writeKeyed(order.finish());
  keyedWay("scalar", added, [0], both.write, "left");
  assert.equal(keyedWay("scalar", fixed, [0], both.write, "right").way, right.way);
  const free = fixed.map(({ second }) => key(second, second, null));
  edit(free, replaceMiddle(free, key(2, 2.25, null)), []);
});

test("a folded run compares each seam to the first retained origin after insert, edit and undo", () => {
  const way = (at: number, offset: number): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1,
    times: Float64Array.of(0, 1, at, 3, 4),
    coefficients: Float64Array.of(0, 1, 0, 0, 1, 1, 0, 0, at + offset, 1, 0, 0, 3, 1, 0, 0),
  });
  const first: IReplay = { now: { targets: [], spans: [], folds: [] } };
  const original = foldCurve(way(2, 0), first);
  assert.ok(!(original instanceof Float64Array));
  assert.deepEqual(original.times, Float64Array.of(0, 4));
  const again = foldCurve(way(2, 0), { before: first.now, now: { targets: [], spans: [], folds: [] } });
  assert.equal(again, original);
  for (const curve of [way(2, 1), way(2.5, 0), way(2.5, 1)]) {
    const changed: IReplay = { before: first.now, now: { targets: [], spans: [], folds: [] } };
    assert.deepEqual(foldCurve(curve, changed), foldCurve(curve));
    assert.deepEqual(foldCurve(way(2, 0), { before: changed.now, now: { targets: [], spans: [], folds: [] } }), original);
  }
});

test.each([16, 32])("keyedWay bypasses keyedRates and channel transposition when all %i interior keys state rates (#8557)", (count) => {
  let valueIndexReads = 0;
  const makeKeys = (openMiddle: boolean): readonly IBaseKey[] =>
    Array.from({ length: count }, (_, i) => {
      const raw = [i, 2 * i, -i];
      const value = new Proxy(raw, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++valueIndexReads;
          return Reflect.get(target, prop, target);
        },
      });
      return {
        second: i * 0.5,
        value,
        rate: openMiddle && i === count / 2 ? null : [2, 4, -2],
      };
    });

  // Capture knots directly without reading knot.value elements inside the writer stub.
  let seenKnots: readonly { readonly second: number; readonly rate: readonly number[] }[] = [];
  const stubWrite = (_name: string, kind: IAutoMovieStagedCurve["kind"], knots: readonly { readonly second: number; readonly value: readonly number[]; readonly rate: readonly number[] }[]): IAutoMovieStagedCurve => {
    seenKnots = knots;
    return { kind, width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) };
  };

  valueIndexReads = 0;
  keyedWay("place", makeKeys(false), [1, 2, -1], stubWrite);
  assert.equal(seenKnots.length, count);
  assert.equal(valueIndexReads, 0, `expected 0 value reads on ${count} all-stated keys, got ${valueIndexReads}`);
  // Real curve output must also match when first/last rates are null (end rates default to `from` and `0`).
  const endDefaults = makeKeys(false).map((one, i) => ({
    ...one,
    rate: i === 0 || i === count - 1 ? null : one.rate,
  }));
  valueIndexReads = 0;
  keyedWay("place", endDefaults, [1, 2, -1], stubWrite);
  assert.equal(valueIndexReads, 0);
  assert.deepEqual(seenKnots[0]!.rate, [1, 2, -1]);
  assert.deepEqual(seenKnots[count - 1]!.rate, [0, 0, 0]);

  // Positive control: one open interior key invokes keyedRates and reads channel values.
  valueIndexReads = 0;
  keyedWay("place", makeKeys(true), [1, 2, -1], stubWrite);
  assert.ok(valueIndexReads >= 3 * count, `expected channel value reads when interior rate is null, got ${valueIndexReads}`);
});

test("recomputes only the edited side of a keyed cut and reuses the untouched side (#8562)", (): void => {
  const buildCut = (preValue: number, postValue: number): readonly IBaseKey[] => [
    { second: 0, value: [0], rate: null },
    { second: 1, value: [preValue], rate: null },
    { second: 2, value: [10], rate: null, incoming: { value: [2], rate: [0] } },
    { second: 3, value: [postValue], rate: null },
    { second: 4, value: [14], rate: null },
  ];
  const initialWriter = writeKeyed([]);
  const original = keyedWay("scalar", buildCut(1, 12), [0], initialWriter.write, "cut");
  const saved = initialWriter.finish();
  assert.equal(saved.length, 2, "keyed cut must store two independent segments (pre-cut and post-cut)");

  const trackWrites = (
    keys: readonly IBaseKey[],
    previous: typeof saved,
  ) => {
    const inner = writeKeyed(previous);
    const reused: string[] = [];
    const recomputed: string[] = [];
    const prevByName = new Map(previous.map((one) => [one.name, one.curve]));
    const result = keyedWay(
      "scalar",
      keys,
      [0],
      (name, kind, knots, fit) => {
        const out = inner.write(name, kind, knots, fit);
        if (prevByName.get(name) === out) reused.push(name);
        else recomputed.push(name);
        return out;
      },
      "cut",
    );
    return { result, reused, recomputed, next: inner.finish() };
  };

  // Edit ONLY post-cut key at t = 3: pre-cut `cut/0` is reused untouched, only `cut/2` recomputes.
  const editPost = trackWrites(buildCut(1, 13.5), saved);
  assert.deepEqual(editPost.reused, ["cut/0"]);
  assert.deepEqual(editPost.recomputed, ["cut/2"]);
  assert.deepEqual(editPost.result, keyedWay("scalar", buildCut(1, 13.5), [0], undefined, "cut"));

  // Edit ONLY pre-cut key at t = 1: post-cut `cut/2` is reused untouched, only `cut/0` recomputes.
  const editPre = trackWrites(buildCut(1.5, 13.5), editPost.next);
  assert.deepEqual(editPre.reused, ["cut/2"]);
  assert.deepEqual(editPre.recomputed, ["cut/0"]);
  assert.deepEqual(editPre.result, keyedWay("scalar", buildCut(1.5, 13.5), [0], undefined, "cut"));

  // Revert to original: both segments match original bit-for-bit.
  assert.deepEqual(keyedWay("scalar", buildCut(1, 12), [0], undefined, "cut"), original);
});

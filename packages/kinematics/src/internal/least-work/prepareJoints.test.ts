import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IJointPart } from "./IJointPart";
import { prepareJoints } from "./prepareJoints";

test.each([24, 48])("one window on %i coordinates needs only the root coordinate map", (count: number) => {
  const interval: IAutoMovieMotionInterval = { start: 0, end: 3 };
  const pieces: IAutoMovieResolvedPieces[] = [{
    body: 0, holder: -1, interval, place: null, attitude: null,
    coordinates: Array.from({ length: count }, () => null),
    still: Float64Array.from({ length: count }, (_, i) => i),
  }];
  const original: MapConstructor = globalThis.Map;
  let maps: number = 0;
  let reads: number = 0;
  const counts: number[] = [];
  const cuts: (readonly IJointPart[])[] = [];
  globalThis.Map = new Proxy(original, {
    construct(target, args) {
      ++maps;
      return Reflect.construct(target, args);
    },
  });
  try {
    const joints: ReturnType<typeof prepareJoints> = prepareJoints(() => {
      ++reads;
      return pieces;
    }, 0);
    counts.push(maps);
    for (let i: number = 0; i < count; ++i) {
      cuts.push(joints([i], interval), joints([i], { start: -0, end: 3 }));
    }
    counts.push(maps);
    for (const window of [{ start: 0, end: 2 }, { start: 0, end: 1 }, { start: 1, end: 2 }]) {
      cuts.push(joints([0], window), joints([0], { ...window }));
      counts.push(maps);
    }
    cuts.push(joints([0, 1], interval), joints([0, 1], interval));
    counts.push(maps);
    cuts.push(joints([0], interval));
  } finally {
    globalThis.Map = original;
  }
  assert.deepEqual(counts, [0, 1, 3, 3, 4, 5]);
  assert.equal(reads, count + 4);
  for (let i: number = 0; i < count + 4; ++i)
    assert.equal(cuts[2 * i], cuts[2 * i + 1]);
  assert.equal(cuts.at(-1), cuts[0]);
  for (let i: number = 0; i < count; ++i)
    assert.equal(cuts[2 * i]![0]!.read().curves[0]![0], i);
  assert.deepEqual(cuts.slice(2 * count, 2 * count + 6).map(([part]) => [part!.start, part!.end]),
    [[0, 2], [0, 2], [0, 1], [0, 1], [1, 2], [1, 2]]);
  assert.deepEqual(cuts[2 * count + 6]![0]!.read().curves.map((curve) => curve[0]), [0, 1]);
});

test("a failed outer read leaves reentrant cuts intact and retries only missing windows", () => {
  const first: IAutoMovieMotionInterval = { start: 0, end: 2 };
  const other: IAutoMovieMotionInterval = { start: 1, end: 2 };
  const stop: Error = new Error("Read failed");
  let reads: number = 0;
  let nested: readonly IJointPart[] | undefined;
  const joints: ReturnType<typeof prepareJoints> = prepareJoints(() => {
    if (++reads === 1) {
      nested = joints([0], other);
      throw stop;
    }
    return [];
  }, 0);
  assert.throws(() => joints([0], first), (error: unknown) => error === stop);
  assert.equal(joints([0], other), nested);
  const retry: readonly IJointPart[] = joints([0], first);
  assert.notEqual(retry, nested);
  assert.equal(joints([-0], { start: -0, end: 2 }), retry);
  const nan: IAutoMovieMotionInterval = { start: NaN, end: NaN };
  assert.equal(joints([1], nan), joints([1], { ...nan }));
  assert.equal(reads, 4);
});

test("a reentrant cut of the same window survives a throwing outer read", () => {
  const interval: IAutoMovieMotionInterval = { start: -1, end: -0 };
  let nested: readonly IJointPart[] | undefined;
  let reads: number = 0;
  const joints: ReturnType<typeof prepareJoints> = prepareJoints(() => {
    if (++reads === 1) {
      nested = joints([0], { start: -1, end: 0 });
      throw new Error("Outer read failed");
    }
    return [];
  }, 0);
  assert.throws(() => joints([0], interval), /Outer read failed/);
  assert.equal(joints([0], interval), nested);
  assert.equal(reads, 2);
});

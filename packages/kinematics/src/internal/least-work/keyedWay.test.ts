import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReplay } from "../span-recalling/IReplay";
import type { IBaseKey } from "./IBaseKey";
import { writeKeyed } from "./writeKeyed";
import { foldCurve } from "./foldCurve";
import { keyedWay } from "./keyedWay";

const key = (second: number, value = second, rate: number | null = 0): IBaseKey =>
  ({ second, value: [value], rate: rate === null ? null : [rate] });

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

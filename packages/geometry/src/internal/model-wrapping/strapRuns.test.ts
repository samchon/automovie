import { vclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evenPoints } from "./evenPoints";
import { outOfSupport } from "./outOfSupport";
import { shareBars } from "./shareBars";
import { splitBars } from "./splitBars";

const p = (x: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z: 0 });
const same = (actual: readonly IAutoMovieVector3[], expected: readonly IAutoMovieVector3[]): void => {
  assert.equal(actual.length, expected.length);
  for (const [i, point] of expected.entries()) assert.ok(vclose(actual[i]!, point, 1e-12), `${i}`);
};

test("bars are shared by length and each run keeps one", (): void => {
  assert.deepEqual(shareBars([1, 3], 4), [1, 3]);
  assert.deepEqual(shareBars([5, 5, 5], 2), [1, 1, 1]);
  assert.deepEqual(shareBars([0, 2], 3), [1, 2]);
});

test("even points lie at equal runs along the line and a closed line runs back", (): void => {
  same(evenPoints([p(0), p(1), p(1, 3)], false, 4), [p(0), p(1), p(1, 1), p(1, 2), p(1, 3)]);
  same(evenPoints([p(0), p(2), p(2, 2), p(0, 2)], true, 8),
    [p(0), p(1), p(2), p(2, 1), p(2, 2), p(1, 2), p(0, 2), p(0, 1)]);
  same(evenPoints([p(1), p(1)], false, 2), [p(1), p(1), p(1)]);
});

test("a longer bar is cut into more pieces, which stay on it and keep its mark", (): void => {
  const { points, marks } = splitBars([p(0), p(1), p(4)], ["short", "long"], 4);
  same(points, [p(0), p(1), p(2), p(3), p(4)]);
  assert.deepEqual(marks, ["short", "long", "long", "long"]);
});

test("a bar that hangs free turns evenly between those that touch", (): void => {
  const out = outOfSupport([null, p(1), null, null, null, p(0, 1), null], p(9));
  same(out, [p(1), p(1), p(0.75, 0.25), p(0.5, 0.5), p(0.25, 0.75), p(0, 1), p(0, 1)]);
  same(outOfSupport([null, null], p(0, 1)), [p(0, 1), p(0, 1)]);
});

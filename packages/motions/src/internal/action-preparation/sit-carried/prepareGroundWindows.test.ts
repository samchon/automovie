import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareGroundWindows } from "./prepareGroundWindows";

/** A foot planted on the ground over a share of the action. */
function plant(start: number, end: number): IAutoMovieMotionHumanContactWindow {
  return { part: "leftFoot", kind: "plant", start, end, support: { kind: "ground" } };
}

/** The action lasts 4 s. */
const DURATION: number = 4;

test("reads no ground without a window or with only empty windows", () => {
  for (const windows of [[], [plant(0.5, 0.5)]]) {
    const grounded = prepareGroundWindows(windows, DURATION);
    for (const t of [-1, 0, 2, 4, 9]) assert.equal(grounded(t), false);
  }
});

test("scales one window by the duration, closed at its start and open at its end", () => {
  const grounded = prepareGroundWindows([plant(0.25, 0.5)], DURATION);
  assert.equal(grounded(0.999), false);
  assert.equal(grounded(1), true);
  assert.equal(grounded(1.999), true);
  assert.equal(grounded(2), false);
});

test("holds a window that reaches the action's end past it", () => {
  const grounded = prepareGroundWindows([plant(0.5, 1)], DURATION);
  assert.equal(grounded(2), true);
  assert.equal(grounded(4), true);
  assert.equal(grounded(100), true);
});

test("reads several windows in any order, skipping gaps and windows another contains", () => {
  const grounded = prepareGroundWindows(
    [plant(0.75, 1), plant(0, 0.25), plant(0.1, 0.2), plant(0.375, 0.5)],
    DURATION,
  );
  const expected: ReadonlyArray<readonly [number, boolean]> = [
    [-0.5, false],
    [0, true],
    [0.5, true],
    [0.999, true],
    [1, false],
    [1.25, false],
    [1.5, true],
    [1.999, true],
    [2, false],
    [2.999, false],
    [3, true],
    [10, true],
  ];
  for (const [t, value] of expected) assert.equal(grounded(t), value, `t=${t}`);
});

test("reads overlapping windows as one ground", () => {
  const grounded = prepareGroundWindows([plant(0, 0.5), plant(0.25, 0.75)], DURATION);
  for (const t of [0, 1.5, 2, 2.5, 2.999]) assert.equal(grounded(t), true, `t=${t}`);
  assert.equal(grounded(3), false);
});

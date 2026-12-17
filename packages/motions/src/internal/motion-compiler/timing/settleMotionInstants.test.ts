import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionInstants } from "./IMotionInstants";
import { settleMotionInstants } from "./settleMotionInstants";

void test("a shared instant waits for the slower of the spans that end there", (): void => {
  const { times, cycle }: IMotionInstants = settleMotionInstants("start", [
    { from: "start", to: "met", seconds: 1 },
    { from: "start", to: "raised", seconds: 0.5 },
    { from: "raised", to: "met", seconds: 0.75 },
    { from: "met", to: "back", seconds: 0.5 },
  ]);
  assert.equal(cycle, undefined);
  assert.deepEqual([...times].sort(), [
    ["back", 1.75],
    ["met", 1.25],
    ["raised", 0.5],
    ["start", 0],
  ]);
});

void test("the order the spans are listed in does not change the seconds", (): void => {
  const { times, cycle }: IMotionInstants = settleMotionInstants("a", [
    { from: "c", to: "d", seconds: 1 },
    { from: "b", to: "c", seconds: 1 },
    { from: "a", to: "b", seconds: 1 },
  ]);
  assert.equal(cycle, undefined);
  assert.equal(times.get("d"), 3);
});

void test("an instant that must follow itself has no schedule", (): void => {
  const { cycle }: IMotionInstants = settleMotionInstants("start", [
    { from: "start", to: "left", seconds: 0 },
    { from: "left", to: "right", seconds: 1 },
    { from: "right", to: "left", seconds: 1 },
  ]);
  assert.ok(cycle === "left" || cycle === "right");
});

void test("an instant the opening never leads to has no second", (): void => {
  const { times }: IMotionInstants = settleMotionInstants("start", [
    { from: "elsewhere", to: "later", seconds: 1 },
  ]);
  assert.deepEqual([...times], [["start", 0]]);
});

import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { commonDuration } from "./commonDuration";
import type { IJerkMove } from "./IJerkMove";
import type { IPathSample } from "./IPathSample";
import { prepareJerkMove } from "./prepareJerkMove";
import { readJerkMove } from "./readJerkMove";

const UNIT: IJerkMove = { from: 0, to: 1, rate: 1, acceleration: 1, jerk: 1 };

test("a unit rest-to-rest move matches the Ruckig reference", () => {
  // Ruckig 14c9814f test/test_target.cpp:205–236 prints ten decimal places.
  const result: ReturnType<typeof prepareJerkMove> = prepareJerkMove(UNIT);
  assert.ok(result.success);
  assert.ok(nclose(result.value.duration, 3.1748021039, 5e-11));
  const middle: IPathSample | null = readJerkMove(result.value, result.value.duration / 2);
  assert.ok(middle && nclose(middle.position, 0.5, Number.EPSILON));
  assert.equal(readJerkMove(result.value, NaN), null);
});

test("constant acceleration, cruise, reversed travel and exact endpoint holds", () => {
  // Binary-exact spans. The first second gains half a unit of speed.
  for (const sign of [-1, 1]) {
    const move: IJerkMove = { ...UNIT, to: sign * 10, rate: 2 };
    const result: ReturnType<typeof prepareJerkMove> = prepareJerkMove(move);
    assert.ok(result.success);
    assert.ok(nclose(result.value.duration, 8, 0));
    for (const [time, distance, speed, a] of [
      [8, 10, 0, 0], [0, 0, 0, 0], [4, 5, 2, 0],
      [1, 1 / 6, 0.5, 1], [7, 10 - 1 / 6, 0.5, -1],
      [2, 7 / 6, 1.5, 1], [3, 3, 2, 0], [-1, 0, 0, 0], [12, 10, 0, 0],
    ]) {
      const sample: IPathSample | null = readJerkMove(result.value, time);
      assert.ok(sample);
      assert.ok(nclose(sample.position, sign * distance, Number.EPSILON));
      assert.ok(nclose(sample.velocity, sign * speed, 0));
      assert.ok(nclose(sample.acceleration, sign * a, 0));
    }
  }
});

test("stretch a no-cruise profile into a common time without a fresh sampling solve", () => {
  let reads: number = 0;
  const move: IJerkMove = {
    ...UNIT, to: 6,
    get rate(): number { reads++; return 4; },
  };
  const result: ReturnType<typeof prepareJerkMove> = prepareJerkMove(move);
  assert.ok(result.success && nclose(result.value.duration, 6, 0));
  const group: ReturnType<typeof commonDuration> =
    commonDuration([{ minimum: result.value.duration }, { minimum: 12 }]);
  assert.ok(group.success);
  const timed: ReturnType<typeof prepareJerkMove> = prepareJerkMove(move, group.value);
  assert.ok(timed.success);
  for (const t of [6, 12, 0, 6]) {
    const sample: IPathSample | null = readJerkMove(timed.value, t);
    assert.ok(sample && nclose(sample.position, t / 2, 0));
  }
  assert.equal(reads, 2);
  assert.ok(!prepareJerkMove(move, 5).success);
});

test("stationary holds need no pulse and invalid or overflowing moves refuse", () => {
  const idle: ReturnType<typeof prepareJerkMove> = prepareJerkMove({ ...UNIT, to: 0 }, 4);
  assert.ok(idle.success && nclose(readJerkMove(idle.value, 2)!.velocity, 0, 0));
  for (const jerk of [0, -1, Infinity, NaN])
    assert.ok(!prepareJerkMove({ ...UNIT, jerk }).success);
  assert.ok(!prepareJerkMove({ ...UNIT, from: -Number.MAX_VALUE, to: Number.MAX_VALUE }).success);
});

test("a rounded minimum can stretch a free rail clock without relaxing a derivative bound", () => {
  for (const [from, to] of [[10, 42], [42, 10]] as const) {
    const move = { from, to, rate: 10, acceleration: 2, jerk: 2 };
    const rounded = 2 * (2 + (Math.sqrt(16.25) - 1.5));
    const free = prepareJerkMove(move);
    assert.ok(free.success);
    const plan = free.value;
    assert.ok(Math.abs(plan.speed) <= move.rate && Math.abs(plan.acceleration) <= move.acceleration &&
      Math.abs(plan.jerk) <= move.jerk);
    assert.deepEqual(readJerkMove(plan, plan.duration), { position: to, velocity: 0, acceleration: 0 });
    assert.ok(!prepareJerkMove(move, rounded).success);
    assert.deepEqual(prepareJerkMove(move, plan.duration), free);
  }
});

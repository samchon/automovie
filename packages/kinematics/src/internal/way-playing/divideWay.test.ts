import assert from "node:assert/strict";
import { test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { divideWay } from "./divideWay";

function stop(at: number): divideWay.IStop {
  return { at, pose: { bodies: [] } };
}

test.each([1, 32, 64, 1024])("every middle pose of %i final intervals is tested exactly once", (count) => {
  const poses = new Map([[0, stop(0)], [1, stop(1)]]);
  let comparisons = 0;
  const result = divideWay(poses.get(0)!, poses.get(1)!, (at, side, near) => {
    assert.equal(side, "right");
    assert.ok(!poses.has(at));
    const middle = stop(at);
    poses.set(at, middle);
    return { success: true, value: { ...middle, pose: near } };
  }, ([from, to], middle) => {
    ++comparisons;
    assert.equal(middle.pose, from.pose);
    assert.equal(middle.at, (to.at + from.at) / 2);
    return to.at - from.at <= 1 / count;
  });
  assert.ok(result.success);
  assert.equal(result.value.undecided, null);
  assert.equal(result.value.stretches.length, count);
  assert.equal(poses.size, 2 * count + 1);
  assert.equal(comparisons, 2 * count - 1);
  for (const [i, [from, to]] of result.value.stretches.entries())
    assert.deepEqual([from.at, to.at], [i / count, (i + 1) / count]);
});

test("a persistent miss is reported even at the final split and the best path is retained", () => {
  let calls = 0;
  const result = divideWay(stop(0), stop(1), (at) => {
    ++calls;
    return { success: true, value: stop(at) };
  }, ([from]) => from.at > 0);
  assert.ok(result.success);
  assert.equal(calls, 21);
  assert.deepEqual(result.value.undecided, [0, 1 / 1024]);
  assert.equal(result.value.stretches.length, 11);
  assert.equal(result.value.stretches.at(-1)![1].at, 1);
});

test("adjacent parameters do not repeat an endpoint solve, and a failed solve still fails", () => {
  const first = stop(1);
  const last = stop(1 + Number.EPSILON);
  const adjacent = divideWay(first, last, () => assert.fail(), () => assert.fail());
  assert.ok(adjacent.success);
  assert.deepEqual(adjacent.value, { stretches: [[first, last]], undecided: [first.at, last.at] });
  const error = stagingFinding({
    kind: "missed", segments: ["course"], value: 0.5,
    expected: "A reachable pose", reason: "The middle lies beyond the joint range.", fix: "Move the middle closer.",
  });
  const failed = { success: false, value: null, errors: [error] } as const;
  assert.equal(divideWay(stop(0), first, () => failed, () => assert.fail()), failed);
});

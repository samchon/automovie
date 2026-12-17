import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareQuadrupedSupportCourse } from "./prepareQuadrupedSupportCourse";

test("prepares each resolvable support once and preserves a moving joint's velocity and authored sink", () => {
  const events = new Map([[3, 6], [1 + Number.EPSILON, 2], [1, 2], [0, 0]]);
  const reads: number[] = [];
  const course = prepareQuadrupedSupportCourse(events, (phase, seconds) => {
    reads.push(seconds);
    const turn: number = phase === 3 ? 2 : phase;
    const limb = { turn, cannon: -turn, offset: phase / 2 };
    return {
      height: 0,
      shift: phase,
      limbs: { leftFore: limb, rightFore: limb, leftHind: limb, rightHind: limb },
    };
  });
  assert.deepEqual(reads, [0, 2, 6]);
  const h: number = 2 ** -20;
  const after = course(1 + h, 0).limbs.leftFore;
  const near = course(1, 0).limbs.leftFore;
  const before = course(1 - h, 0).limbs.leftFore;
  assert.ok(Math.abs((after.turn + before.turn - 2 * near.turn) / h) < 2 * h);
  assert.equal((after.offset - before.offset) / (2 * h), 0.5);
  assert.equal(course(0.75, -0.03).height, -0.03);
  assert.equal(course(0.75, -0.07).height, -0.07);
  assert.deepEqual(course(1 + h, 0).limbs.leftFore, after);
  assert.deepEqual(reads, [0, 2, 6]);
});

test("reports an unreachable support before replay, at the offending key", () => {
  const events = new Map([[0, 0], [1, 2]]);
  const reads: number[] = [];
  assert.throws(() => prepareQuadrupedSupportCourse(events, (_, seconds) => {
    reads.push(seconds);
    if (seconds === 2) throw new RangeError("unreachable at 2 s");
    const limb = { turn: 0, cannon: 0, offset: 0 };
    return { height: 0, shift: 0, limbs: { leftFore: limb, rightFore: limb, leftHind: limb, rightHind: limb } };
  }), /unreachable at 2 s/);
  assert.deepEqual(reads, [0, 2]);
});

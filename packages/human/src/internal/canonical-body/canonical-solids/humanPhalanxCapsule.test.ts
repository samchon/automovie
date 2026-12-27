import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPhalanxCapsule } from "./humanPhalanxCapsule";

test("a joint reaches its next centre and the terminal ball reaches the measured tip", (): void => {
  const from = { x: 1, y: 2, z: 3 };
  const end = { ...from, y: 6 };
  for (const [tip, radius, half] of [[false, 1, 2], [true, 1, 1.5], [true, 4, 0]] as const) {
    const bone = humanPhalanxCapsule(from, end, radius, tip);
    assert.equal(bone.halfLength, half);
    assert.equal(bone.radius, radius);
    assert.deepEqual(bone.transform.position, { x: 0, y: half, z: 0 });
  }
  for (const radius of [0, -1])
    assert.throws(() => humanPhalanxCapsule(from, end, radius, false), RangeError);
  assert.throws(() => humanPhalanxCapsule(from, from, 1, true), RangeError);
  assert.throws(() => humanPhalanxCapsule(
    { ...from, x: -Number.MAX_VALUE }, { ...end, x: Number.MAX_VALUE }, 1, true,
  ), RangeError);
});

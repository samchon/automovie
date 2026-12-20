import assert from "node:assert/strict";
import { test } from "vitest";

import { transportSkinFrame } from "./transportSkinFrame";

test("removes the symmetric stretch after averaging the skin maps", (): void => {
  const frame: Float64Array = new Float64Array(9);
  const rest: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0);
  const jacobian: Float64Array = Float64Array.of(
    0, 0, 1, 1, 0, 0, 0, 1, 0,
    0, 0, 1, 1, 1, 0, 0, 1, 0,
    0, 0, 1, 0, 0, 0, 1, 1, 0,
  );
  transportSkinFrame(frame, 0, rest, jacobian, 0, 9, 18);
  assert.deepEqual(Array.from(frame, Math.abs), [0, 1, 0, 0, 0, 1, 1, 0, 0]);
  for (const index of [1, 5, 6]) assert.equal(frame[index], 1);
  jacobian.fill(0);
  jacobian[3] = 1;
  jacobian[4] = 2;
  transportSkinFrame(frame, 0, rest, jacobian, 0, 9, 18);
  assert.deepEqual(frame, new Float64Array(9));
});

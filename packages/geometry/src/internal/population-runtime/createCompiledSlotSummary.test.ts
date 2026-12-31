import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createCompiledSlotSummary } from "./createCompiledSlotSummary";

describe("createCompiledSlotSummary", () => {
  test("bounds the added points and keeps their running mean", () => {
    const summary = createCompiledSlotSummary();
    summary.add({ x: 0, y: 0, z: 0 });
    summary.add({ x: 4, y: -2, z: 1 });
    summary.add({ x: 2, y: 2, z: -4 });
    const { bounds, centroid } = summary.finish();
    assert.deepEqual(bounds, { min: { x: 0, y: -2, z: -4 }, max: { x: 4, y: 2, z: 1 } });
    assert.ok(Math.abs(centroid.x - 2) < 1e-15);
    assert.ok(Math.abs(centroid.y - 0) < 1e-15);
    assert.ok(Math.abs(centroid.z + 1) < 1e-15);
  });

  test("keeps the mean of the greatest numbers finite", () => {
    const [great, less] = [Number.MAX_VALUE, Number.MAX_VALUE * (1 - Number.EPSILON / 2)];
    assert.ok(less < great);
    const summary = createCompiledSlotSummary();
    for (let i: number = 0; i < 1000; ++i) {
      const x: number = i % 2 === 0 ? great : less;
      summary.add({ x, y: -x, z: i % 2 === 0 ? great : -great });
      const { centroid } = summary.finish();
      // Each step rounds by a few epsilons of the mean.
      const error: number = 4 * (i + 1) * Number.EPSILON;
      assert.ok(Math.abs(centroid.x / great - 1) <= error, `${centroid.x} after ${i}`);
      assert.ok(Math.abs(centroid.y / great + 1) <= error, `${centroid.y} after ${i}`);
      const share: number = i % 2 === 0 ? 1 / (i + 1) : 0;
      assert.ok(Math.abs(centroid.z / great - share) <= error, `${centroid.z} after ${i}`);
    }
  });

  test("leaves an empty summary's bounds inverted at infinity", () => {
    const { bounds, centroid } = createCompiledSlotSummary().finish();
    assert.deepEqual(bounds.min, { x: Infinity, y: Infinity, z: Infinity });
    assert.deepEqual(bounds.max, { x: -Infinity, y: -Infinity, z: -Infinity });
    assert.deepEqual(centroid, { x: 0, y: 0, z: 0 });
  });
});

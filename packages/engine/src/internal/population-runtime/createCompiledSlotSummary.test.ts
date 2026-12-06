import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("leaves an empty summary's bounds inverted at infinity", () => {
    const { bounds, centroid } = createCompiledSlotSummary().finish();
    assert.deepEqual(bounds.min, { x: Infinity, y: Infinity, z: Infinity });
    assert.deepEqual(bounds.max, { x: -Infinity, y: -Infinity, z: -Infinity });
    assert.deepEqual(centroid, { x: 0, y: 0, z: 0 });
  });
});

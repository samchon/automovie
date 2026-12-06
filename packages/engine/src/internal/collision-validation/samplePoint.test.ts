import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { samplePoint } from "./samplePoint";

describe("samplePoint", (): void => {
  test("returns the affine point and an enclosure of it on every axis", (): void => {
    const p = samplePoint({ x: 0, y: 1, z: -2 }, { x: 4, y: 3, z: 2 }, 0.25);
    assert.deepEqual(p.value, { x: 1, y: 1.5, z: -1 });
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(p.bounds[axis].low <= p.value[axis] && p.value[axis] <= p.bounds[axis].high);
  });

  test("gives exact degenerate bounds at the ends", (): void => {
    const p = samplePoint({ x: 0, y: 1, z: -2 }, { x: 4, y: 3, z: 2 }, 1);
    assert.deepEqual(p.value, { x: 4, y: 3, z: 2 });
    assert.deepEqual(p.bounds.x, { low: 4, high: 4 });
  });
});

import type { ISolidSplitVertex } from "./ISolidSplitVertex";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { solidSplitIntersect } from "./solidSplitIntersect";

function vertex(z: number, distance: number, extra: Partial<ISolidSplitVertex> = {}): ISolidSplitVertex {
  return { point: { x: 1, y: 2, z }, normal: null, uv: null, distance: toMotionKeyFraction(distance), ...extra };
}

describe("solidSplitIntersect", () => {
  test("places the crossing at the distances' zero and blends each render attribute by its share", () => {
    const a: ISolidSplitVertex = vertex(-1, -1, { normal: { x: 0, y: 0, z: 1 }, uv: { x: 0, y: 0 }, color: { x: 1, y: 0, z: 0 }, relief: 0 });
    const b: ISolidSplitVertex = vertex(3, 3, { normal: { x: 1, y: 0, z: 0 }, uv: { x: 4, y: 8 }, color: { x: 0, y: 0, z: 1 }, relief: 1 });
    const c: ISolidSplitVertex = solidSplitIntersect(a, b);
    assert.deepEqual(c.point, { x: 1, y: 2, z: 0 });
    assert.deepEqual(c.normal, { x: 0.25, y: 0, z: 0.75 });
    assert.deepEqual(c.uv, { x: 1, y: 2 });
    assert.deepEqual(c.color, { x: 0.75, y: 0, z: 0.25 });
    assert.equal(c.relief, 0.25);
    assert.deepEqual(c.distance, MOTION_KEY_ZERO);
  });

  test("rounds the exact crossing once, the same from either end", () => {
    const a: ISolidSplitVertex = vertex(0.1, -0.1);
    const b: ISolidSplitVertex = vertex(0.7, 0.5);
    const forward: ISolidSplitVertex = solidSplitIntersect(a, b);
    const backward: ISolidSplitVertex = solidSplitIntersect(b, a);
    assert.equal(forward.point.z, backward.point.z);
    assert(Math.abs(forward.point.z - 0.2) <= 2 ** -52);
  });

  test("adds no attribute the source vertices lack", () => {
    const c: ISolidSplitVertex = solidSplitIntersect(vertex(-1, -1), vertex(1, 1));
    assert.equal(c.normal, null);
    assert.equal(c.uv, null);
    assert.equal("color" in c, false);
    assert.equal("relief" in c, false);
  });
});

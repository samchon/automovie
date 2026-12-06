import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeMotionPath } from "./bakeMotionPath";
import { straightSegment } from "./catmull-rom-segment/straightSegment";
import { prepareLeafSample } from "./prepareLeafSample";
import { prepareNearest } from "./prepareNearest";

const L = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }, { x: 6, y: 0, z: 5 }];
const UP = { x: 0, y: 1, z: 0 };
const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, tolerance: number = 1e-12): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < tolerance;

describe("prepareNearest", () => {
  const segments = [straightSegment(L[0]!, L[1]!), straightSegment(L[1]!, L[2]!)];
  const bake = bakeMotionPath(segments, UP);
  const placed = bake.leaves.map((leaf) => ({
    leaf,
    sample: prepareLeafSample(leaf, bake.cubics[leaf.segment]!, () => 0, 0, () => ({ x: 0, y: 0, z: 0, w: 1 })),
  }));
  const nearest = prepareNearest(segments, bake, placed);

  test("drops a perpendicular onto the nearer segment", () => {
    const found = nearest({ x: 3, y: 0, z: 9 });
    assert.ok(Math.abs(found.distance - 8) < 1e-12);
    assert.ok(Math.abs(found.gap - 4) < 1e-12);
    assert.ok(near(found.point, { x: 3, y: 0, z: 5 }));
  });

  test("clamps to an end when the foot falls outside the path", () => {
    const found = nearest({ x: 0, y: 0, z: -3 });
    assert.equal(found.distance, 0);
    assert.ok(Math.abs(found.gap - 3) < 1e-12);
  });

  test("lies on the path for a point on it", () => {
    const found = nearest({ x: 0, y: 0, z: 1.25 });
    assert.ok(found.gap < 1e-12 && Math.abs(found.distance - 1.25) < 1e-12);
  });
});

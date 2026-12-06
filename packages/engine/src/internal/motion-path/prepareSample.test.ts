import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeMotionPath } from "./bakeMotionPath";
import { straightSegment } from "./catmull-rom-segment/straightSegment";
import type { IPlacedLeaf } from "./IPlacedLeaf";
import { prepareLeafSample } from "./prepareLeafSample";
import { prepareSample } from "./prepareSample";

const L = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }, { x: 6, y: 0, z: 5 }];
const UP = { x: 0, y: 1, z: 0 };
const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, tolerance: number = 1e-12): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < tolerance;

function placed(points: typeof L, closed: boolean): { length: number; leaves: IPlacedLeaf[] } {
  const spans: number = closed ? points.length : points.length - 1;
  const segments = Array.from({ length: spans }, (_, i) => straightSegment(points[i]!, points[(i + 1) % points.length]!));
  const bake = bakeMotionPath(segments, UP);
  const roll = () => ({ x: 0, y: 0, z: 0, w: 1 });
  return {
    length: bake.length,
    leaves: bake.leaves.map((leaf) => ({ leaf, sample: prepareLeafSample(leaf, bake.cubics[leaf.segment]!, () => 0, 0, roll) })),
  };
}

describe("prepareSample", () => {
  test("finds the leaf holding a distance and samples it there", () => {
    const { length, leaves } = placed(L, false);
    const at = prepareSample(length, false, leaves);
    assert.ok(near(at(0).point, L[0]!));
    assert.ok(near(at(5).point, L[1]!));
    assert.ok(near(at(10).point, { x: 5, y: 0, z: 5 }));
    assert.equal(at(10).distance, 10);
  });

  test("runs on along the end tangents of an open path", () => {
    const { length, leaves } = placed(L, false);
    const at = prepareSample(length, false, leaves);
    assert.ok(near(at(-2).point, { x: 0, y: 0, z: -2 }));
    assert.ok(near(at(13).point, { x: 8, y: 0, z: 5 }));
  });

  test("wraps a closed path", () => {
    const { length, leaves } = placed([L[0]!, L[1]!, L[2]!], true);
    const at = prepareSample(length, true, leaves);
    assert.ok(near(at(length + 2.5).point, at(2.5).point));
    assert.ok(near(at(-1).point, at(length - 1).point));
  });
});

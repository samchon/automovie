import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeMotionPath } from "./bakeMotionPath";
import { straightSegment } from "./catmull-rom-segment/straightSegment";

const L = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }, { x: 6, y: 0, z: 5 }];
const UP = { x: 0, y: 1, z: 0 };
const near = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, tolerance: number = 1e-12): boolean =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < tolerance;

describe("bakeMotionPath", () => {
  const bake = bakeMotionPath([straightSegment(L[0]!, L[1]!), straightSegment(L[1]!, L[2]!)], UP);

  test("cuts each straight segment into one leaf and sums their lengths", () => {
    assert.equal(bake.leaves.length, 2);
    assert.ok(Math.abs(bake.length - 11) < 1e-12);
    assert.equal(bake.leaves[1]!.segment, 1);
    assert.ok(Math.abs(bake.leaves[1]!.from - 5) < 1e-12);
  });

  test("reads a straight leaf's share linearly by distance", () => {
    assert.ok(Math.abs(bake.leaves[1]!.ratio(3) - 0.5) < 1e-12);
  });

  test("faces the first tangent toward up and carries the frame by the least turn at the corner", () => {
    assert.ok(Math.abs(Math.abs(bake.leaves[0]!.frame.w) - 1) < 1e-12);
    const turned = bake.leaves[1]!.frame;
    const sign: number = Math.sign(turned.w);
    assert.ok(Math.abs(sign * turned.y - Math.SQRT1_2) < 1e-12 && Math.abs(sign * turned.w - Math.SQRT1_2) < 1e-12);
    assert.ok(near(bake.leaves[1]!.tangent, { x: 1, y: 0, z: 0 }));
  });
});

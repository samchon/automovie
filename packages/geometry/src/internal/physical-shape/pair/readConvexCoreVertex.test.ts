import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { prepareConvexCore } from "./prepareConvexCore";
import { readConvexCoreVertex } from "./readConvexCoreVertex";

const PLACE = {
  id: "body",
  material: "solid",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

/** The farthest vertex along a direction, written behind three numbers that must stay. */
function read(shape: IAutoMoviePhysicalShape, x: number, y: number, z: number): { id: number; point: number[] } {
  const out: Float64Array = Float64Array.from([7, 7, 7, 7, 7, 7]);
  const id: number = readConvexCoreVertex(prepareConvexCore(shape), x, y, z, out, 3);
  assert.deepEqual([...out.subarray(0, 3)], [7, 7, 7]);
  return { id, point: [...out.subarray(3)] };
}

describe("readConvexCoreVertex", () => {
  it("reads the corner, the end or the centre that lies farthest", () => {
    const box: IAutoMoviePhysicalShape = { ...PLACE, kind: "box", halfExtents: { x: 1, y: 2, z: 3 } };
    assert.deepEqual(read(box, 1, -1, 1).point, [1, -2, 3]);
    assert.deepEqual(read(box, -1, 1, -1).point, [-1, 2, -3]);
    const capsule: IAutoMoviePhysicalShape = { ...PLACE, kind: "capsule", radius: 0.5, halfLength: 2 };
    assert.deepEqual(read(capsule, 5, -0.1, 0).point, [0, -2, 0]);
    assert.deepEqual(read(capsule, 5, 0.1, 0).point, [0, 2, 0]);
    assert.deepEqual(read({ ...PLACE, kind: "sphere", radius: 4 }, 1, 1, 1).point, [0, 0, 0]);
    const tetrahedron: IAutoMoviePhysicalShape = {
      ...PLACE, kind: "hull", points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 3 }],
    };
    assert.deepEqual(read(tetrahedron, 1, 1, 0).point, [0, 2, 0]);
    assert.deepEqual(read(tetrahedron, 9, 1, 1).point, [1, 0, 0]);
  });

  it("numbers each corner of a box by itself", () => {
    const box: IAutoMoviePhysicalShape = { ...PLACE, kind: "box", halfExtents: { x: 1, y: 1, z: 1 } };
    const ids: Set<number> = new Set();
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) ids.add(read(box, x, y, z).id);
    assert.equal(ids.size, 8);
  });

  it("holds a core back whose squares leave binary64, and a hull without a volume", () => {
    const box = (half: number): IAutoMoviePhysicalShape => ({ ...PLACE, kind: "box", halfExtents: { x: half, y: half, z: half } });
    assert.deepEqual([1, 1e141, 1e-141].map((half) => prepareConvexCore(box(half)).gjkReady), [true, false, false]);
    const sheet: IAutoMoviePhysicalShape = {
      ...PLACE, kind: "hull", points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }],
    };
    assert.equal(prepareConvexCore(sheet).gjkReady, false);
  });
});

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
  it("uses the prepared hull for sparse GJK corner queries with the original tie order", () => {
    const costs = [64, 128].map((count) => {
      const points = Array.from({ length: count }, (_, i) => {
        const angle = 2 * Math.PI * i / count;
        return { x: Math.cos(angle), y: Math.sin(angle), z: i % 2 };
      });
      const core = prepareConvexCore({ ...PLACE, kind: "hull", points });
      assert.equal(core.kind, "hull");
      let reads = 0;
      const counted = { ...core, coords: new Proxy(core.coords, {
        get(target, key) {
          if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
          return Reflect.get(target, key);
        },
      }) };
      const out = new Float64Array(3);
      for (const direction of [0, 1, -1, ...Array.from({ length: 16 }, (_, i) => i / 256)]) {
        const x = Math.cos(direction);
        const y = Math.sin(direction);
        let best = -Infinity;
        let first = -1;
        for (let i = 0; i < core.count; ++i) {
          const along = core.coords[3*i]! * x + core.coords[3*i+1]! * y;
          if (along > best) {
            first = i;
            best = along;
          }
        }
        assert.equal(readConvexCoreVertex(counted, x, y, 0, out, 0), first);
        assert.deepEqual(out, core.coords.slice(3*first, 3*first + 3));
      }
      return reads;
    });
    assert.ok(costs.every((cost) => cost < 19 * 3 * 32), JSON.stringify(costs));
  });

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

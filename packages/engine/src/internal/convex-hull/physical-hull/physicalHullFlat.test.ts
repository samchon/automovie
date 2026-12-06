import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalHullFlat } from "./physicalHullFlat";
import { physicalHullFlatEdgeStride } from "./physicalHullFlatEdgeStride";

describe("physicalHullFlat", () => {
  const square = {
    normal: { x: 0, y: 0, z: 1 },
    offset: 0,
    loop: [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 1, z: 0 },
      { x: 0, y: 1, z: 0 },
    ],
  };
  const triangle = {
    normal: { x: 1, y: 0, z: 0 },
    offset: 2,
    loop: [
      { x: 2, y: 0, z: 0 },
      { x: 2, y: 1, z: 0 },
      { x: 2, y: 0, z: 1 },
    ],
  };

  test("packs each face plane and the start of its edge rows", () => {
    const flat = physicalHullFlat({ faces: [square, triangle] });
    assert.deepEqual(flat.planes, [0, 0, 1, 0, 1, 0, 0, 2]);
    assert.deepEqual(flat.starts, [0, 4, 7]);
    assert.equal(flat.edges.length, 7 * physicalHullFlatEdgeStride);
  });

  test("stores each edge's start, direction, squared length and inward normal", () => {
    // Edge (0,0,0)->(1,0,0) on normal +Z: n x e = (0, 1, 0), offset 0; edge
    // (1,0,0)->(1,1,0): n x e = (-1, 0, 0), offset -1.
    const { edges } = physicalHullFlat({ faces: [square] });
    assert.deepEqual(edges.slice(0, 11), [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0]);
    assert.deepEqual(edges.slice(11, 22), [1, 0, 0, 0, 1, 0, 1, -1, 0, 0, -1]);
  });

  test("returns empty tables without faces", () => {
    assert.deepEqual(physicalHullFlat({ faces: [] }), {
      planes: [],
      starts: [0],
      edges: [],
    });
  });
});

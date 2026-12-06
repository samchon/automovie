import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureMeshDefects } from "./measureMeshDefects";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const CUBE: number[] = Array.from({ length: 24 }, (_: unknown, at: number): number => (Math.floor(at / 3) >> at % 3) & 1);

describe("measureMeshDefects", () => {
  test("finds nothing on a closed outward cube and three open edges on a lone triangle", () => {
    assert.deepEqual(measureMeshDefects({ positions: CUBE, indices: CUBE_INDICES }), []);
    assert.deepEqual(measureMeshDefects({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: null }), [
      { kind: "open", vertices: [0, 1] },
      { kind: "open", vertices: [1, 2] },
      { kind: "open", vertices: [2, 0] },
    ]);
  });

  test("lists each edge of a flipped cube face once, at that face, in its own traversal", () => {
    assert.deepEqual(measureMeshDefects({ positions: CUBE, indices: [0, 3, 2, ...CUBE_INDICES.slice(3)] }), [
      { kind: "inconsistent", vertices: [0, 3] },
      { kind: "inconsistent", vertices: [3, 2] },
      { kind: "inconsistent", vertices: [2, 0] },
    ]);
  });

  test("names a fin edge non-manifold at its first triangle", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1];
    assert.deepEqual(measureMeshDefects({ positions, indices: [0, 1, 2, 1, 0, 3, 0, 1, 4] }), [
      { kind: "non-manifold", vertices: [0, 1] },
      { kind: "open", vertices: [1, 2] },
      { kind: "open", vertices: [2, 0] },
      { kind: "open", vertices: [0, 3] },
      { kind: "open", vertices: [3, 1] },
      { kind: "open", vertices: [1, 4] },
      { kind: "open", vertices: [4, 0] },
    ]);
  });

  test("keeps a welded-degenerate triangle out of the edge table and flags slivers above the limit", () => {
    // Vertex 3 shares vertex 0's weld cell.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0];
    assert.deepEqual(measureMeshDefects({ positions, indices: [0, 1, 3] }), [{ kind: "degenerate", vertices: [0, 1, 3] }]);
    // Right isosceles legs 1 have aspect 2.
    assert.deepEqual(measureMeshDefects({ positions, indices: [0, 1, 2] }, { sliver: 1.5 })[0], { kind: "sliver", vertices: [0, 1, 2] });
    assert.equal(measureMeshDefects({ positions, indices: [0, 1, 2] }, { sliver: 2 }).length, 3);
  });

  test("refuses malformed buffers, options and indices", () => {
    assert.throws(() => measureMeshDefects({ positions: [0, 0, 0, 1], indices: null }), /whole xyz triples/);
    assert.throws(() => measureMeshDefects({ positions: CUBE, indices: [0, 1] }), /not in threes/);
    assert.throws(() => measureMeshDefects({ positions: CUBE.slice(0, 9), indices: null }, { weld: 0 }), /positive cell count/);
    assert.throws(() => measureMeshDefects({ positions: CUBE.slice(0, 9), indices: null }, { sliver: 0 }), /positive aspect/);
    assert.throws(() => measureMeshDefects({ positions: CUBE, indices: [0, 1, 8] }), /not one of the 8 vertices/);
  });
});

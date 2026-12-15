import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { inspectMeshTopology } from "./inspectMeshTopology";

const CUBE_INDICES: number[] = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
];
const cube = (side: number): number[] => Array.from({ length: 24 }, (_: unknown, at: number): number => side * ((Math.floor(at / 3) >> at % 3) & 1));
const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });

describe("inspectMeshTopology", () => {
  test("finds a closed cube watertight with its unit volume", () => {
    assert.deepEqual(inspectMeshTopology(mesh(cube(1), CUBE_INDICES)), {
      triangles: 12, degenerate: 0, degenerateTriangles: [], boundaryEdges: 0, nonManifoldEdges: 0, watertight: true, volume: 1,
    });
  });

  test("counts open and fin edges and the origin-tetrahedron volume of an open patch", () => {
    const patch = inspectMeshTopology(mesh([1, 0, 0, 0, 1, 0, 0, 0, 1], null));
    assert.deepEqual([patch.boundaryEdges, patch.watertight, patch.volume], [3, false, 1 / 6]);
    const fin = inspectMeshTopology(mesh([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1], [0, 1, 2, 1, 0, 3, 0, 1, 4]));
    assert.deepEqual([fin.nonManifoldEdges, fin.boundaryEdges, fin.watertight], [1, 6, false]);
  });

  test("lists a welded-degenerate triangle and keeps it out of the edge count", () => {
    const collapsed = inspectMeshTopology(mesh([0, 0, 0, 1, 0, 0, 0, 0, 0], null));
    assert.deepEqual([collapsed.degenerateTriangles, collapsed.boundaryEdges, collapsed.watertight, collapsed.volume], [[0], 0, false, 0]);
  });

  test("switches to the exact sum where the direct one could overflow and refuses an unrepresentable volume", () => {
    assert.equal(inspectMeshTopology(mesh(cube(2 ** 341), CUBE_INDICES)).volume, 2 ** 1023);
    assert.throws(() => inspectMeshTopology(mesh(cube(2 ** 342), CUBE_INDICES)), /signed volume overflows/);
    // An unused far vertex forces the exact path without changing the volume.
    assert.equal(inspectMeshTopology(mesh([1, 0, 0, 0, 1, 0, 0, 0, 1, 1e300, 0, 0], [0, 1, 2])).volume, 1 / 6);
  });

  test("keeps a large tetrahedron's volume and winding sign past an overflowing six-volume", () => {
    const tetra = (side: number, indices: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3]) =>
      mesh([0, 0, 0, side, 0, 0, 0, side, 0, 0, 0, side], indices);
    const unit = inspectMeshTopology(tetra(1));
    assert.deepEqual([unit.volume, unit.boundaryEdges, unit.triangles], [1 / 6, 0, 4]);
    const side: number = 1e103;
    const large = inspectMeshTopology(tetra(side));
    assert.ok(large.watertight && Math.abs(large.volume / ((side / 6) * side * side) - 1) < 1e-15, `${large.volume}`);
    assert.equal(inspectMeshTopology(tetra(side, [3, 2, 1, 2, 3, 0, 3, 1, 0, 1, 2, 0])).volume, -large.volume);
    assert.throws(() => inspectMeshTopology(tetra(1e104)), /signed volume overflows/);
  });

  test("gives exact zero volume to a patch through the origin and to a mesh without triangles", () => {
    assert.equal(inspectMeshTopology(mesh([0, 0, 0, 1e200, 0, 0, 0, 1e200, 0], [0, 1, 2])).volume, 0);
    const empty = inspectMeshTopology(mesh([Number.MAX_VALUE, 0, 0], []));
    assert.deepEqual([empty.triangles, empty.boundaryEdges, empty.volume], [0, 0, 0]);
  });

  test("refuses a used vertex whose weld cell overflows", () => {
    assert.throws(() => inspectMeshTopology(mesh([1e300, 0, 0, 0, 1, 0, 0, 0, 1], [0, 1, 2])), /unrepresentable weld cell/);
  });
});

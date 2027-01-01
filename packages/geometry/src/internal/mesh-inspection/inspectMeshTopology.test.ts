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

  test("collapses a triangle whose two corners part by less than its far corner rounds", () => {
    const far = inspectMeshTopology(mesh([1e100, 0, 0, 0, 1, 0, 0, 0, 1], [0, 1, 2]));
    assert.deepEqual([far.degenerateTriangles, far.boundaryEdges], [[0], 0]);
    const wide = inspectMeshTopology(mesh([1e100, 0, 0, 0, 1e100, 0, 0, 0, 1], [0, 1, 2]));
    assert.deepEqual([wide.degenerateTriangles, wide.boundaryEdges], [[], 3]);
  });

  test("verifies a 20,000-triangle closed torus watertight with consistent volume", () => {
    const uSteps: number = 100;
    const vSteps: number = 100;
    const major: number = 2;
    const minor: number = 0.5;
    const positions: number[] = new Array<number>(uSteps * vSteps * 3);
    for (let i: number = 0; i < uSteps; ++i) {
      const u: number = (2 * Math.PI * i) / uSteps;
      const cu: number = Math.cos(u);
      const su: number = Math.sin(u);
      for (let j: number = 0; j < vSteps; ++j) {
        const v: number = (2 * Math.PI * j) / vSteps;
        const r: number = major + minor * Math.cos(v);
        const at: number = (i * vSteps + j) * 3;
        positions[at] = r * cu;
        positions[at + 1] = r * su;
        positions[at + 2] = minor * Math.sin(v);
      }
    }
    const indices: number[] = new Array<number>(uSteps * vSteps * 6);
    let write: number = 0;
    for (let i: number = 0; i < uSteps; ++i) {
      const iNext: number = (i + 1) % uSteps;
      for (let j: number = 0; j < vSteps; ++j) {
        const jNext: number = (j + 1) % vSteps;
        const a: number = i * vSteps + j;
        const b: number = iNext * vSteps + j;
        const c: number = iNext * vSteps + jNext;
        const d: number = i * vSteps + jNext;
        indices[write++] = a;
        indices[write++] = b;
        indices[write++] = c;
        indices[write++] = a;
        indices[write++] = c;
        indices[write++] = d;
      }
    }
    const topology = inspectMeshTopology(mesh(positions, indices));
    assert.equal(topology.triangles, 20_000);
    assert.equal(topology.degenerate, 0);
    assert.equal(topology.boundaryEdges, 0);
    assert.equal(topology.nonManifoldEdges, 0);
    assert.equal(topology.watertight, true);
    // A ring of faces turns a polygon of area n r^2 sin(2 pi / n) / 2 about the axis at R, by a chord for each step.
    const polygon: number = (vSteps * minor * minor * Math.sin((2 * Math.PI) / vSteps)) / 2;
    const volume: number = polygon * major * uSteps * Math.sin((2 * Math.PI) / uSteps);
    assert.ok(Math.abs(topology.volume - volume) <= 1e-12 * volume, `${topology.volume} instead of ${volume}`);
  });
});

test("translation and face order cannot reverse the signed unit tetrahedron", () => {
  const faces = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]];
  for (const origin of [0, -(2 ** 28), 2 ** 28]) {
    const points = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1].map((x) => x + origin);
    for (const a of faces) for (const b of faces) for (const c of faces) {
      if (a === b || a === c || b === c) continue;
      const d = faces.find((f) => f !== a && f !== b && f !== c)!;
      const order = [...a, ...b, ...c, ...d];
      for (const reversed of [false, true]) {
        const result = inspectMeshTopology(mesh(points, reversed ? [...order].reverse() : order));
        assert.equal(result.watertight, true);
        assert.equal(result.volume, reversed ? -1 / 6 : 1 / 6);
      }
    }
  }
});

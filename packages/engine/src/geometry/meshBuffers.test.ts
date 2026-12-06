import { AutoMovieEngineGeometry as Geometry } from "@automovie/engine";
import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

describe("mesh buffers", () => {
  test("appends flat normals, UVs and rebased indices to owned targets", () => {
    const mesh = Geometry.emptyMeshTarget();
    const empty = Geometry.emptyMeshTarget();
    for (const field of ["positions", "normals", "uvs", "indices"] as const) {
      assert.deepEqual(mesh[field], []);
      assert.notEqual(mesh[field], empty[field]);
    }
    const origin = { x: 0, y: 0, z: 0 };
    Geometry.pushFlatTriangle(mesh, [
      [origin, 0, 0], [{ x: 2, y: 0, z: 0 }, 2, 0], [{ x: 0, y: 2, z: 0 }, 0, 2],
    ]);
    assert.deepEqual(mesh.positions, [0, 0, 0, 2, 0, 0, 0, 2, 0]);
    assert.deepEqual(mesh.uvs, [0, 0, 2, 0, 0, 2]);
    assert.deepEqual(mesh.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
    Geometry.pushFlatTriangle(mesh, [
      [origin, 0, 0], [{ x: 0, y: 0, z: 1 }, 0, 1], [{ x: 1, y: 0, z: 0 }, 1, 0],
    ]);
    assert.deepEqual(mesh.normals.slice(9), [0, 1, 0, 0, 1, 0, 0, 1, 0]);
    assert.deepEqual(mesh.indices, [0, 1, 2, 3, 4, 5]);
    Geometry.pushFlatTriangle(empty, [
      [origin, 0, 0], [{ x: 1, y: 0, z: 0 }, 1, 0], [{ x: 2, y: 0, z: 0 }, 2, 0],
    ]);
    assert.deepEqual(empty.normals, Array(9).fill(0));
  });

  test("borrows positions and indices and pools area-weighted normals only at named aliases", () => {
    const positions = [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 9, 9, 9];
    const indices = [0, 1, 2, 5, 3, 4];
    const plain = Geometry.meshOf(positions, indices);
    assert.equal(plain.positions, positions);
    assert.equal(plain.indices, indices);
    assert.deepEqual([plain.uvs, plain.skin], [null, null]);
    assert.deepEqual(plain.normals, [
      0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0,
    ]);
    const pooled = Geometry.meshOf(positions, indices, null, [[0, 5]]).normals!;
    const norm = Math.sqrt(17);
    for (const vertex of [0, 5]) {
      const offset = vertex * 3;
      assert.ok(Math.abs(pooled[offset]!) <= 1e-15);
      assert.ok(Math.abs(pooled[offset + 1]! - 1 / norm) <= 1e-15);
      assert.ok(Math.abs(pooled[offset + 2]! - 4 / norm) <= 1e-15);
    }
    assert.deepEqual(pooled.slice(3, 15), plain.normals!.slice(3, 15));
  });

  test("expands consecutive implicit indices and diagnoses incomplete or dangling indices", () => {
    const mesh = triangle(null);
    assert.deepEqual(Geometry.triangleIndicesOf(mesh, "probe"), [0, 1, 2]);
    const explicit = [2, 1, 0];
    assert.equal(Geometry.triangleIndicesOf({ ...mesh, indices: explicit }, "probe"), explicit);
    for (const [bad, diagnostic] of [
      [{ ...mesh, positions: [0, 0, 0, 1] }, /probe needs positions in whole xyz triples/],
      [{ ...mesh, indices: [0, 1] }, /probe needs triangle indices in threes/],
      [{ ...mesh, indices: [0, 1, 3] }, /probe indexes a vertex the mesh does not carry/],
      [{ ...mesh, indices: [0, 1, -1] }, /probe indexes a vertex the mesh does not carry/],
    ] satisfies [IAutoMovieMesh, RegExp][])
      assert.throws(() => Geometry.triangleIndicesOf(bad, "probe"), diagnostic);
  });

  test("separates coincident but unconnected faces and locates welded degeneracy", () => {
    const original = triangle([0, 1, 2]);
    assert.equal(Geometry.countMeshComponents({
      ...original, positions: [...original.positions, 1, 1, 0], indices: [0, 1, 2, 1, 3, 2],
    }), 1);
    assert.equal(Geometry.countMeshComponents({
      ...original, positions: [...original.positions, ...original.positions], indices: [0, 1, 2, 3, 4, 5],
    }), 2);
    assert.equal(Geometry.countMeshComponents({ ...original, positions: [...original.positions, 9, 9, 9] }), 1);
    assert.equal(Geometry.countMeshComponents({ ...original, positions: [], indices: [] }), 0);
    const degenerate = {
      ...original, positions: [...original.positions, 1, 0, 0],
      indices: [0, 1, 2, 0, 0, 2, 1, 3, 2, 2, 1, 0],
    };
    assert.deepEqual(Geometry.weldedDegenerateTriangles(degenerate), [1, 2]);
    assert.throws(() => Geometry.weldedDegenerateTriangles({ ...degenerate, indices: [0, 1, 4] }), /does not carry/);
  });
});

describe("procedural mesh merging", () => {
  test("rebases indexed and implicit parts and publishes their exact group ranges", () => {
    const first = { id: "tread", mesh: triangle([0, 1, 2]) };
    const second = { id: "riser", mesh: triangle(null), transform: { translation: { x: 0, y: 0, z: 2 } } };
    const before = structuredClone([first, second]);
    const assembly = Geometry.mergeMeshParts([first, second]);
    assert.deepEqual(assembly.groups, [{ id: "tread", start: 0, count: 3 }, { id: "riser", start: 3, count: 3 }]);
    assert.deepEqual(assembly.mesh.positions, [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2, 1, 0, 2, 0, 1, 2]);
    assert.deepEqual(assembly.mesh.indices, [0, 1, 2, 3, 4, 5]);
    assert.deepEqual([first, second], before);
    assert.throws(() => Geometry.mergeMeshParts([first, { ...second, id: first.id }]), /mesh part id "tread" must be unique/);
    assert.throws(() => Geometry.mergeMeshParts([first, { ...second, mesh: triangle([0, 1]) }]), /mesh part "riser" needs triangle indices in threes/);
  });

  test("merges large arrays without argument-spread limits and retains only common attributes", () => {
    const vertexCount = 48_004;
    const large = mesh(Array<number>(vertexCount * 3).fill(0), Array<number>(216_000).fill(vertexCount - 1));
    const small = { ...triangle(null), uvs: [0, 0, 1, 0, 0, 1] };
    const result = Geometry.mergeMeshes([large, small]);
    assert.equal(result.positions.length, (vertexCount + 3) * 3);
    assert.equal(result.indices!.length, 216_003);
    assert.deepEqual(result.indices!.slice(-4), [vertexCount - 1, vertexCount, vertexCount + 1, vertexCount + 2]);
    assert.equal(result.normals, null);
    assert.equal(result.uvs, null);
    const common = Geometry.mergeMeshes([small, small]);
    assert.equal(common.normals?.length, 18);
    assert.equal(common.uvs?.length, 12);
    assert.deepEqual(Geometry.mergeMeshes([]).positions, []);
    assert.throws(() => Geometry.mergeMeshes([{ ...small, indices: [0, 1, 3] }]), /indexes a vertex/);
    assert.throws(() => Geometry.mergeMeshes([small, { ...small, normals: [0, 0, 1] }]), /one normal per vertex/);
    assert.throws(
      () => Geometry.mergeMeshes([{ ...small, skin: { joints: [], boneIndices: [], weights: [] } }]),
      /procedural rigid-mesh merge does not accept skinning/,
    );
  });
});

function mesh(positions: number[], indices: number[] | null): IAutoMovieMesh {
  return { positions, indices, normals: null, uvs: null, skin: null };
}

function triangle(indices: number[] | null): IAutoMovieMesh {
  return {
    ...mesh([0, 0, 0, 1, 0, 0, 0, 1, 0], indices),
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
  };
}

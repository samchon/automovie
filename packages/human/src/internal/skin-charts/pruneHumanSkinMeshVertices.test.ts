import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { pruneCoveredHumanSkin } from "../model/pruneCoveredHumanSkin";
import type { IHumanPrunedMesh } from "./IHumanPrunedMesh";
import { pruneHumanSkinMeshVertices } from "./pruneHumanSkinMeshVertices";

function buildTwoTriangleMesh(): IAutoMovieMesh {
  return {
    positions: new Float32Array([
      0, 0, 0,
      1, 0, 0,
      0, 1, 0,
      1, 1, 0,
    ]),
    normals: new Float32Array([
      0, 0, 1,
      0, 0, 1,
      0, 0, 1,
      0, 0, 1,
    ]),
    uvs: new Float32Array([
      0, 0,
      1, 0,
      0, 1,
      1, 1,
    ]),
    indices: [0, 1, 2, 1, 3, 2],
    skin: null,
  };
}

describe("pruneHumanSkinMeshVertices", (): void => {
  test("drops triangles touching pruned vertices and compacts surviving indices", (): void => {
    const mesh: IAutoMovieMesh = buildTwoTriangleMesh();
    const pruned = pruneHumanSkinMeshVertices(mesh, [1, 1, 1, 0]);
    assert.equal(pruned.droppedVertices, 1);
    assert.equal(pruned.droppedTriangles, 1);
    assert.deepEqual(pruned.mesh.indices, [0, 1, 2]);
    assert.deepEqual(Array.from(pruned.retainedTriangles), [0]);
  });

  test("refuses out-of-range triangle corner and sparse morph indices instead of writing undefined", (): void => {
    const base: IAutoMovieMesh = buildTwoTriangleMesh();
    for (const badIndices of [
      [0, 1, 4],
      [-1, 1, 2],
      [0, 1.5, 2],
      [0, Number.MAX_SAFE_INTEGER, 2],
    ]) {
      assert.throws(
        () => pruneHumanSkinMeshVertices({ ...base, indices: badIndices }, [1, 1, 1, 1]),
        RangeError,
        `expected RangeError for indices ${JSON.stringify(badIndices)}`,
      );
    }

    assert.throws(
      () =>
        pruneHumanSkinMeshVertices(
          {
            ...base,
            targets: [{ name: "bad", indices: [0, 99], positions: [0, 0, 0, 0, 0, 0], normals: null }],
          },
          [1, 1, 1, 1],
        ),
      RangeError,
    );
  });

  test("pruneCoveredHumanSkin refuses out-of-range covered triangle indices", (): void => {
    const mesh: IAutoMovieMesh = buildTwoTriangleMesh();
    for (const badTri of [-1, 2, 0.5, Number.MAX_SAFE_INTEGER]) {
      assert.throws(
        () => pruneCoveredHumanSkin(mesh, [badTri]),
        RangeError,
        `expected RangeError for covered triangle ${String(badTri)}`,
      );
    }
    const ok = pruneCoveredHumanSkin(mesh, [1]);
    assert.equal(ok.droppedVertices, 1);
    assert.deepEqual(ok.mesh.indices, [0, 1, 2]);
    // A mesh without triangles has none to cover.
    for (const indices of [[], new Uint32Array(0)])
      assert.throws(() => pruneCoveredHumanSkin({ ...mesh, indices }, [0]), RangeError);
  });

  test("every set of texture coordinates follows its vertices", (): void => {
    const mesh: IAutoMovieMesh = {
      ...buildTwoTriangleMesh(),
      moreUvs: [Float32Array.of(0.5, 0, 0.25, 0, 0, 0.5, 0.25, 0.5), [9, 8, 7, 6, 5, 4, 3, 2]],
    };
    assert.deepEqual(pruneCoveredHumanSkin(mesh, []).mesh.moreUvs, mesh.moreUvs);
    // The first triangle takes its own corner 0 with it.
    const { mesh: pruned, retainedVertices } = pruneCoveredHumanSkin(mesh, [0]);
    assert.deepEqual([...retainedVertices], [1, 2, 3]);
    assert.deepEqual(pruned.uvs, Float32Array.of(1, 0, 0, 1, 1, 1));
    assert.deepEqual(pruned.moreUvs, [Float32Array.of(0.25, 0, 0, 0.5, 0.25, 0.5), [7, 6, 5, 4, 3, 2]]);
    assert.throws(() => pruneHumanSkinMeshVertices({ ...mesh, moreUvs: [[0, 0]] }, [1, 1, 1, 1]), RangeError);
  });

  test("triangles without indices are covered as the same ones with indices are", (): void => {
    const listed: IAutoMovieMesh = {
      positions: Array.from({ length: 18 }, (_, i) => i),
      normals: null, uvs: null, indices: [0, 1, 2, 3, 4, 5],
      skin: {
        joints: ["one", "two"], boneIndices: [0, 0, 0, 1, 1, 1], weights: [1, 1, 1, 1, 1, 1], influences: 1,
      } as unknown as IAutoMovieMesh["skin"],
      targets: [{ name: "smile", indices: [2, 4], positions: [1, 1, 1, 2, 2, 2], normals: null }],
    };
    const plain: IAutoMovieMesh = { ...listed, indices: null };
    for (const covered of [[], [0], [1], [0, 1]]) {
      const [a, b] = [listed, plain].map((mesh) => pruneCoveredHumanSkin(mesh, covered)) as [IHumanPrunedMesh, IHumanPrunedMesh];
      assert.equal(b.mesh.indices, null);
      assert.deepEqual({ ...b, mesh: { ...b.mesh, indices: a.mesh.indices } }, a);
      assert.equal(b.droppedTriangles, covered.length);
    }
    const { mesh, retainedVertices } = pruneCoveredHumanSkin(plain, [0]);
    assert.deepEqual([...retainedVertices], [3, 4, 5]);
    assert.deepEqual(mesh.positions, [9, 10, 11, 12, 13, 14, 15, 16, 17]);
    assert.deepEqual(mesh.targets, [{ name: "smile", indices: [1], positions: [2, 2, 2], normals: null }]);
    assert.throws(() => pruneCoveredHumanSkin(plain, [2]), RangeError);
  });

  test("a vertex that outlives its triangle without indices takes no corner of another", (): void => {
    const mesh: IAutoMovieMesh = {
      positions: Array.from({ length: 18 }, (_, i) => i), normals: null, uvs: null, indices: null, skin: null,
    };
    const pruned = pruneHumanSkinMeshVertices(mesh, [1, 0, 1, 1, 1, 1]);
    assert.deepEqual([...pruned.retainedVertices], [0, 2, 3, 4, 5]);
    assert.deepEqual([...pruned.mesh.indices!], [2, 3, 4]);
    assert.deepEqual([...pruned.retainedTriangles], [1]);
    assert.equal(pruned.droppedTriangles, 1);
  });
});

import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { pruneCoveredHumanSkin } from "../model/pruneCoveredHumanSkin";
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
      [0, Number.NaN, 2],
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
    for (const badTri of [-1, 2, 0.5, Number.NaN]) {
      assert.throws(
        () => pruneCoveredHumanSkin(mesh, [badTri]),
        RangeError,
        `expected RangeError for covered triangle ${String(badTri)}`,
      );
    }
    const ok = pruneCoveredHumanSkin(mesh, [1]);
    assert.equal(ok.droppedVertices, 1);
    assert.deepEqual(ok.mesh.indices, [0, 1, 2]);
  });
});

import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mergeMeshParts } from "./mergeMeshParts";

const triangle = (): IAutoMovieMesh => ({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null });

describe("mergeMeshParts", (): void => {
  test("merges placed parts and names each part's index range", (): void => {
    const assembly = mergeMeshParts([
      { id: "a", mesh: triangle() },
      { id: "b", mesh: triangle(), transform: { translation: { x: 0, y: 0, z: 5 } } },
    ]);
    assert.deepEqual(assembly.groups, [
      { id: "a", start: 0, count: 3 },
      { id: "b", start: 3, count: 3 },
    ]);
    assert.deepEqual(assembly.mesh.indices, [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(assembly.mesh.positions.slice(9), [0, 0, 5, 1, 0, 5, 0, 1, 5]);
  });

  test("refuses a repeated part id and a part without triangles", (): void => {
    assert.throws(() => mergeMeshParts([{ id: "a", mesh: triangle() }, { id: "a", mesh: triangle() }]), /^Error: mesh part id "a" must be unique$/);
    assert.throws(
      () => mergeMeshParts([{ id: "a", mesh: { ...triangle(), indices: [0, 1] } }]),
      /^Error: mesh part "a" needs triangle indices in threes$/,
    );
  });

  test("counts an unindexed part by its vertices", (): void => {
    const assembly = mergeMeshParts([{ id: "loose", mesh: { ...triangle(), indices: null } }]);
    assert.deepEqual(assembly.groups, [{ id: "loose", start: 0, count: 3 }]);
  });
});

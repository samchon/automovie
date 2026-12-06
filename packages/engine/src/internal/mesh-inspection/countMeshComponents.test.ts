import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { countMeshComponents } from "./countMeshComponents";

const mesh = (positions: number[], indices: number[] | null) => ({ positions, normals: null, uvs: null, indices, skin: null });
const SQUARE: number[] = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];

describe("countMeshComponents", () => {
  test("joins triangles sharing a vertex index and separates disjoint ones", () => {
    assert.equal(countMeshComponents(mesh(SQUARE, [0, 1, 2, 0, 2, 3])), 1);
    assert.equal(countMeshComponents(mesh([...SQUARE, ...SQUARE], [0, 1, 2, 4, 5, 6])), 2);
    // A shared corner index joins two triangles that share no edge.
    assert.equal(countMeshComponents(mesh([...SQUARE, ...SQUARE], [0, 1, 2, 2, 5, 6])), 1);
  });

  test("counts by index rather than position and skips unused vertices", () => {
    // A nonindexed square has two triangles with no index in common.
    assert.equal(countMeshComponents(mesh([...SQUARE.slice(0, 9), 0, 0, 0, 1, 1, 0, 0, 1, 0], null)), 2);
    assert.equal(countMeshComponents(mesh(SQUARE, [0, 1, 2])), 1);
    assert.equal(countMeshComponents(mesh(SQUARE, [])), 0);
  });
});

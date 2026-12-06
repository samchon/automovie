import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitSubdivisionCage } from "./admitSubdivisionCage";
import { refineSubdivisionPoints } from "./refineSubdivisionPoints";
import { refineSubdivisionUvs } from "./refineSubdivisionUvs";

// Two unit quads side by side, sharing edge 1-4.
const STRIP = { positions: [0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 1, 1, 0, 2, 1, 0], faces: [[0, 1, 4, 3], [1, 2, 5, 4]] };
const refine = (cage: Parameters<typeof admitSubdivisionCage>[0]) => {
  const level = admitSubdivisionCage(cage);
  return refineSubdivisionUvs(level.topology, level.uvs!, level.cornerUvs!, refineSubdivisionPoints(level.topology, level.positions).masks);
};
const uvOf = (uvs: number[], index: number): number[] => uvs.slice(2 * index, 2 * index + 2);

describe("refineSubdivisionUvs", () => {
  test("pins boundary UVs, splits boundary edges at midpoints and centres each face", () => {
    const { uvs, cornerUvs } = refine({ positions: STRIP.positions.slice(0, 12), faces: [[0, 1, 2, 3]], uvs: [0, 0, 1, 0, 1, 1, 0, 1], uvFaces: [[0, 1, 2, 3]] });
    assert.deepEqual(uvs, [0, 0, 1, 0, 1, 1, 0, 1, 0.5, 0, 1, 0.5, 0.5, 1, 0, 0.5, 0.5, 0.5]);
    assert.deepEqual(cornerUvs, [0, 4, 8, 7, 1, 5, 8, 4, 2, 6, 8, 5, 3, 7, 8, 6]);
  });

  test("shares one smooth edge UV across a continuous interior edge", () => {
    const { uvs, cornerUvs } = refine({ ...STRIP, uvs: [0, 0, 1, 0, 2, 0, 0, 1, 1, 1, 2, 1], uvFaces: STRIP.faces });
    // Corner 1 (face 0 at vertex 1) and corner 7 (face 1 at vertex 4) both run along edge 1-4.
    assert.equal(cornerUvs[4 * 1 + 1], cornerUvs[4 * 7 + 1]);
    assert.deepEqual(uvOf(uvs, cornerUvs[4 * 1 + 1]!), [1, 0.5]);
    assert.equal(uvs.length, 2 * (6 + 7 + 2));
  });

  test("gives each side of a UV seam its own edge UV", () => {
    const { uvs, cornerUvs } = refine({ ...STRIP, uvs: [0, 0, 1, 0, 1, 1, 0, 1, 10, 0, 11, 0, 11, 1, 10, 1], uvFaces: [[0, 1, 2, 3], [4, 5, 6, 7]] });
    assert.deepEqual([uvOf(uvs, cornerUvs[4 * 1 + 1]!), uvOf(uvs, cornerUvs[4 * 7 + 1]!)], [[1, 0.5], [10, 0.5]]);
    assert.equal(uvs.length, 2 * (8 + 8 + 2));
  });
});

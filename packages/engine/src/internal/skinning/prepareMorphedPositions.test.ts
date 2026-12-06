import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMorphedPositions } from "./prepareMorphedPositions";

// One vertex with two morph targets: +x and +y deltas.
const MESH: IAutoMovieMesh = {
  positions: [1, 2, 3],
  normals: null,
  uvs: null,
  indices: null,
  skin: null,
  targets: [
    { name: "wide", positions: [1, 0, 0], normals: null },
    { name: "tall", positions: [0, 2, 0], normals: null },
  ],
};

describe("prepareMorphedPositions", () => {
  test("adds each target's delta scaled by its weight", () => {
    assert.deepEqual(prepareMorphedPositions(MESH)([0.5, 0.25]), [1.5, 2.5, 3]);
  });

  test("skips absent and zero weights and copies the rest positions", () => {
    const morphed = prepareMorphedPositions(MESH);
    assert.deepEqual(morphed([undefined, 0]), [1, 2, 3]);
    const plain = morphed(undefined);
    assert.deepEqual(plain, [1, 2, 3]);
    assert.notEqual(plain, MESH.positions);
  });
});

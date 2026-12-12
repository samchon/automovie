import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { prepareMorphedPositionsBuffer } from "./prepareMorphedPositionsBuffer";

// Three vertices; one target moves the second and third, the other the first.
const DENSE: IAutoMovieMesh = {
  positions: [0, 0, 0, 1, 1, 1, 2, 2, 2],
  normals: null,
  uvs: null,
  indices: null,
  skin: null,
  targets: [
    { name: "lift", positions: [0, 0, 0, 0, 3, 0, 0, 0, -1], normals: null },
    { name: "push", positions: [2, 0, 0, 0, 0, 0, 0, 0, 0], normals: null },
  ],
};
const SPARSE: IAutoMovieMesh = {
  ...DENSE,
  targets: [
    { name: "lift", indices: [1, 2], positions: [0, 3, 0, 0, 0, -1], normals: null },
    { name: "push", indices: [0], positions: [2, 0, 0], normals: null },
  ],
};

describe("prepareMorphedPositionsBuffer", () => {
  test("a sparse target adds its deltas at its listed vertices, as its dense form does", () => {
    const sparse = prepareMorphedPositionsBuffer(SPARSE);
    const dense = prepareMorphedPositionsBuffer(DENSE);
    assert.deepEqual([...sparse([0.5, 0.25])], [0.5, 0, 0, 1, 2.5, 1, 2, 2, 1.5]);
    assert.deepEqual([...sparse([0.5, 0.25])], [...dense([0.5, 0.25])]);
    assert.deepEqual([...sparse([0, 1])], [...dense([0, 1])]);
  });

  test("returns the rest positions when no listed target has weight", () => {
    const morphed = prepareMorphedPositionsBuffer(SPARSE);
    assert.deepEqual([...morphed(undefined)], DENSE.positions);
    assert.deepEqual([...morphed([0, undefined])], DENSE.positions);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexedClothEdgeWeights } from "./indexedClothEdgeWeights";

describe("indexedClothEdgeWeights", () => {
  test("weighs the closest points of two crossing edges by their fractions", () => {
    // a-b along x at y = 0 and c-d along z at y = 1 cross over (1, *, 0).
    const weights = indexedClothEdgeWeights(
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 0, z: 0 },
      { x: 1, y: 1, z: -3 },
      { x: 1, y: 1, z: 1 },
    );
    const expected = [0.75, 0.25, -0.25, -0.75];
    weights.forEach((weight: number, at: number): void =>
      assert.ok(Math.abs(weight - expected[at]!) < 1e-12, String(weights)),
    );
  });

  test("sums the first edge's weights to one and the second's to minus one", () => {
    const [w0, w1, w2, w3] = indexedClothEdgeWeights(
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 2, z: 0 },
      { x: 3, y: 0, z: 1 },
      { x: 0, y: 1, z: 2 },
    );
    assert.ok(Math.abs(w0 + w1 - 1) < 1e-12);
    assert.ok(Math.abs(w2 + w3 + 1) < 1e-12);
  });
});

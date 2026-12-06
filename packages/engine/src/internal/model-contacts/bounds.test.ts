import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bounds } from "./bounds";

describe("bounds", () => {
  test("returns the componentwise least and greatest positions", () => {
    assert.deepEqual(bounds({ positions: [1, -2, 3, -4, 5, 0, 2, 2, -6], normals: null, uvs: null, indices: null, skin: null }), {
      low: [-4, -2, -6],
      high: [2, 5, 3],
    });
  });

  test("returns an empty box for no positions", () => {
    assert.deepEqual(bounds({ positions: [], normals: null, uvs: null, indices: null, skin: null }), {
      low: [Infinity, Infinity, Infinity],
      high: [-Infinity, -Infinity, -Infinity],
    });
  });
});

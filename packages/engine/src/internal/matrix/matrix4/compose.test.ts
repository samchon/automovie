import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compose } from "./compose";
import { transformPoint } from "./transformPoint";

describe("compose", () => {
  test("scales, then rotates, then translates a point", () => {
    // A half turn about +Z: (2, 3, 4) → (−2, −3, 4), then + (1, 2, 3).
    const matrix: number[] = compose(
      { x: 1, y: 2, z: 3 },
      { x: 0, y: 0, z: 1, w: 0 },
      { x: 2, y: 3, z: 4 },
    );
    assert.deepStrictEqual(transformPoint(matrix, { x: 1, y: 1, z: 1 }), {
      x: -1,
      y: -1,
      z: 7,
    });
  });

  test("lays the columns out column-major with an affine last row", () => {
    assert.deepStrictEqual(
      compose({ x: 5, y: 6, z: 7 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 2, y: 3, z: 4 }),
      [2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 5, 6, 7, 1],
    );
  });
});

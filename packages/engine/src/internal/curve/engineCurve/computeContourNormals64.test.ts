import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { computeContourNormals64 } from "./computeContourNormals64";

describe("computeContourNormals64", () => {
  test("normalizes the area vector of a counter-clockwise face at each corner", () => {
    assert.deepEqual(
      computeContourNormals64(
        [
          [0, 0, 0],
          [2, 0, 0],
          [0, 3, 0],
          [9, 9, 9],
        ],
        [[0, 1, 2]],
      ),
      [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    );
  });

  test("weights faces by area before normalizing", () => {
    // Two faces at the shared vertex 0: area vectors (0, 0, 4) and (0, -8, 0)
    // sum to (0, -8, 4), whose unit is (0, -2, 1) / sqrt 5.
    const normals = computeContourNormals64(
      [
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
        [0, 0, 4],
      ],
      [
        [0, 1, 2],
        [0, 1, 3],
      ],
    );
    const root: number = Math.sqrt(5);
    assert.ok(Math.abs(normals[1]! + 2 / root) < 1e-15);
    assert.ok(Math.abs(normals[2]! - 1 / root) < 1e-15);
  });

  test("keeps a zero vector where opposite faces cancel", () => {
    const normals = computeContourNormals64(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        [0, 1, 2],
        [0, 2, 1],
      ],
    );
    assert.deepEqual(normals, [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

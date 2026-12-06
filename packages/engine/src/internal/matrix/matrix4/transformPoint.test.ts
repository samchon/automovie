import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { identity } from "./identity";
import { transformPoint } from "./transformPoint";

describe("transformPoint", () => {
  test("adds the translation column to the linear part", () => {
    // Column-major: x' = 2x + 5, y' = 3y + 6, z' = 4z + 7.
    const matrix: number[] = [2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 5, 6, 7, 1];
    assert.deepStrictEqual(transformPoint(matrix, { x: 1, y: -1, z: 0.5 }), {
      x: 7,
      y: 3,
      z: 9,
    });
  });

  test("keeps a point under the identity", () => {
    const point = { x: 1.25, y: -3, z: 8 };
    assert.deepStrictEqual(transformPoint(identity(), point), point);
  });
});

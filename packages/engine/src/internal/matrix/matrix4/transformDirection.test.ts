import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compose } from "./compose";
import { transformDirection } from "./transformDirection";

describe("transformDirection", () => {
  test("scales and rotates a direction without translating it", () => {
    const matrix: number[] = compose(
      { x: 10, y: 20, z: 30 },
      { x: 0, y: 0, z: 1, w: 0 },
      { x: 2, y: 3, z: 4 },
    );
    assert.deepStrictEqual(transformDirection(matrix, { x: 1, y: 1, z: 1 }), {
      x: -2,
      y: -3,
      z: 4,
    });
  });
});

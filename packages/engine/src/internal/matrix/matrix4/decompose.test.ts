import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compose } from "./compose";
import { decompose } from "./decompose";

describe("decompose", () => {
  test("inverts compose for a half turn and a positive scale", () => {
    const position = { x: 1, y: 2, z: 3 };
    const rotation = { x: 0, y: 0, z: 1, w: 0 };
    const scale = { x: 2, y: 3, z: 4 };
    assert.deepStrictEqual(decompose(compose(position, rotation, scale)), {
      position,
      rotation,
      scale,
    });
  });

  test("reads the identity rotation through the positive-trace branch", () => {
    const { rotation, scale } = decompose(
      compose({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 }),
    );
    assert.deepStrictEqual(rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepStrictEqual(scale, { x: 1, y: 1, z: 1 });
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { compose } from "./compose";
import { decompose } from "./decompose";
import { dot } from "../../rotation/quaternion/dot";
import { normalize } from "../../rotation/quaternion/normalize";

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

  test("gives a mirrored matrix back from a unit rotation and a negative scale", () => {
    const turn = normalize({ x: 0.3, y: -0.5, z: 0.2, w: 0.7 });
    for (const [x, y, z] of [[-2, 3, 4], [2, -3, 4], [2, 3, -4], [-2, -3, -4], [-2, -3, 4]] as const) {
      const matrix: number[] = compose({ x: 1, y: 2, z: 3 }, turn, { x, y, z });
      const { position, rotation, scale } = decompose(matrix);
      assert.ok(Math.abs(dot(rotation, rotation) - 1) <= 1e-14);
      assert.equal(Math.sign(scale.x), Math.sign(x * y * z));
      compose(position, rotation, scale).forEach((value: number, place: number): void =>
        assert.ok(Math.abs(value - matrix[place]!) <= 1e-14, `${place}`));
    }
  });

  test("gives a sheared matrix a unit rotation along its X axis", () => {
    const { rotation, scale } = decompose([0, 2, 0, 0, -1, 1, 0, 0, 0, 0, 3, 0, 0, 0, 0, 1]);
    // X runs along +Y and Y leans back toward it, so the turn is 90 degrees about Z.
    assert.ok(Math.abs(rotation.z - Math.SQRT1_2) <= 1e-15 && Math.abs(rotation.w - Math.SQRT1_2) <= 1e-15);
    assert.deepStrictEqual(scale, { x: 2, y: Math.SQRT2, z: 3 });
  });
});

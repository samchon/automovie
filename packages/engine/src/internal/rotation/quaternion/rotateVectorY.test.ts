import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rotateVectorY } from "./rotateVectorY";

describe("rotateVectorY", () => {
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  test("reads +X's image under a quarter turn about +Z as +Y", () => {
    assert.ok(Math.abs(rotateVectorY(quarterZ, { x: 1, y: 0, z: 0 }) - 1) <= 1e-15);
  });

  test("keeps Y under a turn about +Y", () => {
    assert.ok(
      Math.abs(
        rotateVectorY({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, { x: 4, y: 5, z: 6 }) - 5,
      ) <= 1e-14,
    );
  });

  test("recovers a representable result whose direct terms overflow", () => {
    // 2 sin 45° * 0.9 MAX overflows, though the image is 0.9 MAX along +Y.
    const length: number = 0.9 * Number.MAX_VALUE;
    const y: number = rotateVectorY(quarterZ, { x: length, y: 0, z: 0 });
    assert.ok(Math.abs(y / length - 1) <= 1e-15, `${y}`);
  });
});

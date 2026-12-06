import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readQuaternionAngleAfterNormalization } from "./readQuaternionAngleAfterNormalization";

describe("readQuaternionAngleAfterNormalization", () => {
  test("measures between rotations of different scales", () => {
    // (0, 0, 3, 3) is a quarter turn about +Z; (0, 0, 1, 0) is a half turn.
    const angle: number = readQuaternionAngleAfterNormalization(
      { x: 0, y: 0, z: 3, w: 3 },
      { x: 0, y: 0, z: 1, w: 0 },
    );
    assert.ok(Math.abs(angle - Math.PI / 2) <= 4e-16, `${angle}`);
  });

  test("rescales a first rotation whose squares overflow", () => {
    // 1e300 squared overflows; the rotation is still a quarter turn about +X.
    const angle: number = readQuaternionAngleAfterNormalization(
      { x: 1e300, y: 0, z: 0, w: 1e300 },
      { x: 0, y: 0, z: 0, w: 1 },
    );
    assert.ok(Math.abs(angle - Math.PI / 2) <= 4e-16, `${angle}`);
  });

  test("measures from the identity when the first rotation is zero", () => {
    assert.equal(
      readQuaternionAngleAfterNormalization({ x: 0, y: 0, z: 0, w: 0 }, { x: 0, y: 1, z: 0, w: 0 }),
      Math.PI,
    );
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readQuaternionAngle } from "./readQuaternionAngle";

describe("readQuaternionAngle", () => {
  test("normalizes the first rotation before measuring", () => {
    // (0, 0, 1, 1) is a quarter turn about +Z; (0, 0, 1, 0) is a half turn.
    const angle: number = readQuaternionAngle({ x: 0, y: 0, z: 1, w: 1 }, { x: 0, y: 0, z: 1, w: 0 });
    assert.ok(Math.abs(angle - Math.PI / 2) <= 4e-16, `${angle}`);
  });

  test("reads zero between a rotation and itself", () => {
    const q = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    assert.equal(readQuaternionAngle(q, q), 0);
  });

  test("measures from the identity when the first rotation is zero", () => {
    assert.equal(
      readQuaternionAngle({ x: 0, y: 0, z: 0, w: 0 }, { x: 1, y: 0, z: 0, w: 0 }),
      Math.PI,
    );
  });
});

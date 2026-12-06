import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { relativeQuaternionAngle } from "./relativeQuaternionAngle";

describe("relativeQuaternionAngle", () => {
  const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

  test("reads a quarter turn from the identity", () => {
    // 2 atan2(sqrt 1/2, sqrt 1/2) is pi / 2.
    assert.equal(relativeQuaternionAngle(0, 0, 0, 1, quarterZ), Math.PI / 2);
  });

  test("reads zero after the inverse of the same turn", () => {
    // (0, 0, -s, s) * (0, 0, s, s) has w = 2 s^2 and z = s^2 - s^2 = 0.
    assert.equal(relativeQuaternionAngle(0, 0, -Math.SQRT1_2, Math.SQRT1_2, quarterZ), 0);
  });

  test("reads the double cover as the same rotation", () => {
    assert.equal(
      relativeQuaternionAngle(0, 0, 0, 1, { x: -0, y: -0, z: -Math.SQRT1_2, w: -Math.SQRT1_2 }),
      Math.PI / 2,
    );
  });

  test("reads a half turn about a perpendicular axis as pi", () => {
    assert.equal(relativeQuaternionAngle(0, 0, 0, 1, { x: 1, y: 0, z: 0, w: 0 }), Math.PI);
  });
});

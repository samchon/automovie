import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { signedDot } from "./signedDot";

describe("signedDot", () => {
  test("is the four-component dot product with the local quaternion, sign kept", () => {
    const raw = { x: 9, y: 9, z: 9, w: 9 };
    assert.equal(signedDot(1, 2, 3, 4, raw, { x: 0.5, y: -1, z: 0, w: 2 }), 6.5);
    assert.equal(signedDot(0, 0, 0, 1, raw, { x: 0, y: 0, z: 0, w: -1 }), -1);
  });
});

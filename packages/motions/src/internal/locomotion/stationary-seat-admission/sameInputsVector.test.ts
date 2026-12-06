import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameInputsVector } from "./sameInputsVector";

describe("sameInputsVector", () => {
  test("matches vectors equal on every axis", () => {
    assert.equal(sameInputsVector({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }), true);
  });

  test("tells a signed zero or any one axis apart", () => {
    assert.equal(sameInputsVector({ x: 0, y: 0, z: 0 }, { x: 0, y: -0, z: 0 }), false);
    for (const q of [{ x: 2, y: 2, z: 3 }, { x: 1, y: 3, z: 3 }, { x: 1, y: 2, z: 4 }])
      assert.equal(sameInputsVector({ x: 1, y: 2, z: 3 }, q), false);
  });
});

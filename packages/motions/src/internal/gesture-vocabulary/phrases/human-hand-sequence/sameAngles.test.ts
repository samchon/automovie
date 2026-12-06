import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { sameAngles } from "./sameAngles";

describe("sameAngles", () => {
  const a = { x: 10, y: -5, z: 30 };

  test("agrees within a nanodegree of Euclidean distance", () => {
    assert.equal(sameAngles(a, a), true);
    assert.equal(sameAngles(a, { x: 10 + 0.6e-9, y: -5 + 0.6e-9, z: 30 }), true);
  });

  test("differs beyond it, on any axis", () => {
    assert.equal(sameAngles(a, { x: 10, y: -5, z: 30 + 2e-9 }), false);
    assert.equal(sameAngles(a, { x: 10 + 0.8e-9, y: -5 - 0.8e-9, z: 30 }), false);
  });
});

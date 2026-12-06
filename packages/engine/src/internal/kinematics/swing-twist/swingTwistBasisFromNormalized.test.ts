import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { swingTwistBasisFromNormalized } from "./swingTwistBasisFromNormalized";

describe("swingTwistBasisFromNormalized", () => {
  test("takes the twist as the rest direction and completes the circle frame by u x e1", () => {
    const basis = swingTwistBasisFromNormalized({ flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } });
    assert.deepEqual(basis.u, { x: 0, y: 0, z: 1 });
    assert.deepEqual(basis.e1, { x: 1, y: 0, z: 0 });
    assert.deepEqual(basis.f, { x: 1, y: 0, z: 0 });
    assert.deepEqual(basis.a, { x: 0, y: 1, z: 0 });
    assert.deepEqual(basis.e2, { x: 0, y: 1, z: 0 });
  });
});

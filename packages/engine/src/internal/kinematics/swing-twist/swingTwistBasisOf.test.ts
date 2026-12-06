import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { swingTwistBasisOf } from "./swingTwistBasisOf";

describe("swingTwistBasisOf", () => {
  test("normalizes scaled axes before building the basis", () => {
    const basis = swingTwistBasisOf({ flexion: { x: 2, y: 0, z: 0 }, abduction: { x: 0, y: 3, z: 0 }, twist: { x: 0, y: 0, z: 5 } });
    assert.deepEqual(basis.u, { x: 0, y: 0, z: 1 });
    assert.deepEqual(basis.e1, { x: 1, y: 0, z: 0 });
    assert.deepEqual(basis.e2, { x: 0, y: 1, z: 0 });
  });

  test("refuses a zero axis", () => {
    assert.throws(() => swingTwistBasisOf({ flexion: { x: 0, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } }), /swingTwistRange axes/);
  });
});

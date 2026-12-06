import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { multiply } from "./multiply";

describe("multiply", () => {
  const i = { x: 1, y: 0, z: 0, w: 0 };
  const j = { x: 0, y: 1, z: 0, w: 0 };

  test("follows Hamilton's ij = k and ji = -k", () => {
    assert.deepEqual(multiply(i, j), { x: 0, y: 0, z: 1, w: 0 });
    assert.deepEqual(multiply(j, i), { x: 0, y: 0, z: -1, w: 0 });
  });

  test("squares a unit imaginary to -1", () => {
    assert.deepEqual(multiply(i, i), { x: 0, y: 0, z: 0, w: -1 });
  });

  test("keeps a quaternion under the identity", () => {
    const q = { x: 0.5, y: -0.5, z: 0.5, w: 0.5 };
    assert.deepEqual(multiply(q, { x: 0, y: 0, z: 0, w: 1 }), q);
  });
});

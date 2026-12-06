import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameRotation } from "./sameRotation";

describe("sameRotation", () => {
  test("matches identical components, treating signed zeros alike", () => {
    assert.ok(sameRotation({ x: 0, y: 0.6, z: 0, w: 0.8 }, { x: -0, y: 0.6, z: 0, w: 0.8 }));
  });

  test("tells apart the antipodal quaternion and a one-ulp change", () => {
    assert.equal(sameRotation({ x: 0, y: 0.6, z: 0, w: 0.8 }, { x: 0, y: -0.6, z: 0, w: -0.8 }), false);
    assert.equal(sameRotation({ x: 0, y: 0.6, z: 0, w: 0.8 }, { x: 0, y: 0.6, z: 0, w: 0.8 + 2 ** -52 }), false);
  });
});

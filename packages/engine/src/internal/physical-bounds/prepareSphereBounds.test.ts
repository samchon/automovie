import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSphereBounds } from "./prepareSphereBounds";

describe("prepareSphereBounds", () => {
  test("bounds a sphere by its center and radius", () => {
    assert.deepEqual(prepareSphereBounds(0.5)({ x: 1, y: 2, z: -1 }), {
      min: { x: 0.5, y: 1.5, z: -1.5 },
      max: { x: 1.5, y: 2.5, z: -0.5 },
    });
  });
});

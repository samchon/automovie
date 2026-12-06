import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { elevation } from "./elevation";

describe("elevation", () => {
  test("reads the angle above the ground plane in degrees", () => {
    assert.equal(elevation({ x: 0, y: 1, z: 0 }), 90);
    assert.equal(elevation({ x: 0, y: -1, z: 0 }), -90);
    assert.equal(elevation({ x: 3, y: 0, z: 4 }), 0);
    assert.ok(Math.abs(elevation({ x: 1, y: 1, z: 0 }) - 45) <= 1e-12);
  });
});

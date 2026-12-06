import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { swingPhysicalStanceSwingForce } from "./swingPhysicalStanceSwingForce";

describe("swingPhysicalStanceSwingForce", () => {
  test("is the mass times the acceleration plus gravity's support", () => {
    assert.deepEqual(
      swingPhysicalStanceSwingForce({ mass: 2, gravity: 9.5, acceleration: { x: 1, y: -0.5, z: -3 } }),
      { x: 2, y: 18, z: -6 },
    );
  });
});

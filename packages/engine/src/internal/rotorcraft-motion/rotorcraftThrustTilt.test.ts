import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotorcraftThrustTilt } from "./rotorcraftThrustTilt";

describe("rotorcraftThrustTilt", (): void => {
  test("is zero for vertical thrust and 90 degrees for horizontal thrust", (): void => {
    assert.equal(rotorcraftThrustTilt({ x: 0, y: 9.8, z: 0 }), 0);
    assert.ok(Math.abs(rotorcraftThrustTilt({ x: 0, y: 0, z: 5 }) - 90) <= 1e-13);
  });

  test("measures the tilt from +Y in degrees, whatever the heading", (): void => {
    assert.ok(Math.abs(rotorcraftThrustTilt({ x: 3, y: 5, z: 4 }) - 45) <= 1e-13);
    assert.ok(Math.abs(rotorcraftThrustTilt({ x: -1, y: -Math.sqrt(3), z: 0 }) - 150) <= 1e-12);
  });
});

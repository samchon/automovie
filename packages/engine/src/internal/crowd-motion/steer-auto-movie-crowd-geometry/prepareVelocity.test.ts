import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareVelocity } from "./prepareVelocity";

describe("prepareVelocity", () => {
  test("reads zero for a still obstacle", () => {
    assert.deepEqual(prepareVelocity({ footprint: [] })(3), { x: 0, y: 0, z: 0 });
  });

  test("reads a moving obstacle's horizontal velocity", () => {
    // Position (2t, 5, t²): velocity (2, ·, 2t); the central difference is exact for a quadratic.
    const read = prepareVelocity({
      footprint: [],
      motion: (t: number) => ({ position: { x: 2 * t, y: 5, z: t * t }, yaw: 0 }),
    });
    const velocity = read(1.5);
    assert.ok(Math.abs(velocity.x - 2) < 1e-9 && Math.abs(velocity.z - 3) < 1e-9, JSON.stringify(velocity));
    assert.equal(velocity.y, 0);
  });
});

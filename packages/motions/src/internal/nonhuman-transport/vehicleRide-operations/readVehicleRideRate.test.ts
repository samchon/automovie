import assert from "node:assert/strict";
import { test } from "vitest";


import { VehicleRideFixture } from "../../test/motions/entity/internal/VehicleRideFixture";
import { readVehicleRideRate } from "./readVehicleRideRate";

const { close, state } = VehicleRideFixture;

test("reads level chassis rates along and across travel in either direction", () => {
  const given = state(0);
  for (const [reverse, direction] of [[false, -1], [true, 1]] as const) {
    const result = readVehicleRideRate({ ...given, reverse });
    assert.ok(result);
    // A half-turn faces -Z, and v^2/r = 9/4 m/s^2 points to the travel's left.
    close(result.velocity.x, 0);
    close(result.velocity.z, direction * 3);
    close(result.acceleration.x, direction * 2.25);
    close(result.acceleration.z, direction * 2);
    assert.deepEqual(result.angularVelocity, { x: 0, y: 0.75, z: 0 });
    assert.deepEqual(result.transform.position, given.placement.translation);
  }
  assert.equal(readVehicleRideRate({ ...given, grade: 0.25 }), null);
});

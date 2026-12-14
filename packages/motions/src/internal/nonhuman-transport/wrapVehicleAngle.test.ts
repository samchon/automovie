import assert from "node:assert/strict";
import { test } from "vitest";
import { wrapVehicleAngle } from "./wrapVehicleAngle";

test("uses the positive half-turn at the angle wrapping seam", () => {
  assert.deepEqual([-540, -181, -180, 0, 180, 181, 540, 721].map(wrapVehicleAngle), [
    180,
    179,
    180,
    0,
    180,
    -179,
    180,
    1,
  ]);
});

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareVehicleParkOffset } from "./prepareVehicleParkOffset";
import { wrapVehicleAngle } from "./wrapVehicleAngle";

test("accumulates finished pedal parks and eases only the active correction", () => {
  const correction: (angle: number) => number = prepareVehicleParkOffset([
    { start: 100, end: 140, delta: 32 },
    { start: 200, end: 240, delta: -16 },
  ]);

  // A minimum-jerk move is halfway complete at its midpoint. Its value
  // at quarter time is 53/512, so a 32 degree move contributes 53/16 degrees.
  assert.deepEqual([240, 120, 110, 100, 170, 220, 90].map(correction), [
    16,
    16,
    53 / 16,
    0,
    32,
    24,
    0,
  ]);
  assert.equal(prepareVehicleParkOffset([])(180), 0);
});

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

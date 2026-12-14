import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVehicleAckermann } from "@automovie/interface";


import { VehicleAdmissionFixture } from "../../test/motions/entity/internal/VehicleAdmissionFixture";
import { admitVehicleLock } from "./admitVehicleLock";

const { bend, straight } = VehicleAdmissionFixture;

test("measures the lock radius at the root rather than at the rear axle", () => {
  const car: IAutoMovieVehicleAckermann = {
    type: "ackermann",
    wheelbase: 3,
    track: 1.5,
    rear: 4,
    column: "steering",
    ratio: 2,
    lock: 90,
    wheels: [],
  };
  // A 45 degree wheel angle gives a 3 m axle radius and a 5 m root radius.
  assert.equal(
    admitVehicleLock(car, { ...straight, bends: [{ ...bend, radius: 5.1 }] }),
    null,
  );
  const refusal = admitVehicleLock(car, { ...straight, bends: [bend] });
  assert.equal(refusal?.errors[0]?.path, "$input.samples[1]");
  assert.equal(refusal?.errors[0]?.feasible?.kind, "range");
  assert.ok(Math.abs((refusal?.errors[0]?.feasible?.minimum ?? 0) - 5) <= 1e-12);
});

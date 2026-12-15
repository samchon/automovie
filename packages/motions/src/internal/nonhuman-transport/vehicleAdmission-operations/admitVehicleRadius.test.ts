import assert from "node:assert/strict";
import { test } from "vitest";


import { VehicleAdmissionFixture } from "../../test/motions/entity/internal/VehicleAdmissionFixture";
import { admitVehicleRadius } from "./admitVehicleRadius";

const { bend, straight } = VehicleAdmissionFixture;

test("admits a bend on the axle radius bound and names the narrower field", () => {
  assert.equal(admitVehicleRadius(2, { ...straight, bends: [bend] }), null);
  const refusal = admitVehicleRadius(3, { ...straight, bends: [bend] });
  assert.equal(refusal?.errors[0]?.path, "$input.samples[1]");
  assert.equal(refusal?.errors[0]?.value, 2);
  assert.deepEqual(refusal?.errors[0]?.feasible, {
    kind: "range",
    minimum: 3,
    maximum: null,
    unit: "m",
  });
});

import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionVehicleDrive } from "@automovie/interface";


import { VehicleAdmissionFixture } from "../../test/motions/entity/internal/VehicleAdmissionFixture";
import { admitVehicleCoasts } from "./admitVehicleCoasts";

const { straight } = VehicleAdmissionFixture;

test("accepts touching coasts and refuses the first overlap or extension", () => {
  const first: IAutoMovieMotionVehicleDrive.ICoast = { from: 1, to: 4 };
  assert.equal(admitVehicleCoasts([first, { from: 4, to: 10 }], straight), null);
  for (const second of [{ from: 3, to: 7 }, { from: 4, to: 11 }, { from: 4, to: 4 }]) {
    const refusal = admitVehicleCoasts([first, second], straight);
    assert.equal(refusal?.errors[0]?.path, "$input.coasts[1]");
    assert.equal(refusal?.errors[0]?.value, second.from);
    assert.deepEqual(refusal?.errors[0]?.feasible, {
      kind: "range",
      minimum: 4,
      maximum: 10,
      unit: "m",
    });
  }
});

import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";


import { VehicleAdmissionFixture } from "../../test/motions/entity/internal/VehicleAdmissionFixture";
import { admitVehicleSteps } from "./admitVehicleSteps";

const { straight } = VehicleAdmissionFixture;

test("allows a standing curvature change and refuses the first moving change", () => {
  const stopped: IAutoMovieMotionTrajectory.IStep = {
    field: "samples[1]",
    distance: 0,
    time: 1,
    before: 0,
    after: 0.25,
    speed: 0,
  };
  assert.equal(admitVehicleSteps({ ...straight, steps: [stopped] }), null);
  const moving: IAutoMovieMotionTrajectory.IStep = {
    ...stopped,
    field: "samples[2]",
    distance: 2,
    time: 2,
    before: 0.25,
    after: -0.125,
    speed: 2,
  };
  const refusal = admitVehicleSteps({ ...straight, steps: [stopped, moving] });
  assert.equal(refusal?.errors[0]?.path, "$input.samples[2]");
  assert.equal(refusal?.errors[0]?.value, -0.375);
  assert.deepEqual(refusal?.errors[0]?.feasible, {
    kind: "range",
    minimum: 0,
    maximum: 0,
    unit: "1/m",
  });
});

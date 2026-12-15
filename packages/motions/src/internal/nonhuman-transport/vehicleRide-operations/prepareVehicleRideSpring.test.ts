import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVehicle } from "@automovie/interface";


import { VehicleRideFixture } from "../../test/motions/entity/internal/VehicleRideFixture";
import { prepareVehicleRideSpring } from "./prepareVehicleRideSpring";

const { close, path, state } = VehicleRideFixture;

test("settles pitch and roll to the signed constant chassis drive without live reads", () => {
  // Standard gravity in m/s². The fixture varies speed and radius so the
  // tangential and centripetal accelerations both stay at one g.
  const gravity: number = 9.80665;
  const modes: IAutoMovieVehicle.ISuspension = {
    pitch: { frequency: 1, damping: 0.5, gradient: 3 },
    roll: { frequency: 1, damping: 0.5, gradient: 4 },
    heave: { frequency: 1, damping: 0.5 },
  };
  for (const [reverse, direction] of [[false, 1], [true, -1]] as const) {
    let reads: number = 0;
    const source = path((second) => {
      reads++;
      const speed: number = 4 + gravity * second;
      return {
        ...state(second),
        speed,
        acceleration: gravity,
        curvature: gravity / (speed * speed),
        reverse,
      };
    });
    const prepared = prepareVehicleRideSpring(modes, source);
    assert.ok("sample" in prepared);
    const before: number = reads;
    assert.ok(before > 0);
    for (const second of [0.25, 0.125, -1, 3, 0.125]) {
      const body = prepared.sample(second);
      close(body.pitch, -direction * 3);
      close(body.roll, direction * 4);
      close(body.heave, 0);
    }
    assert.equal(reads, before);
  }
  const refusal = prepareVehicleRideSpring(
    { ...modes, pitch: { ...modes.pitch, frequency: 0 } },
    path(() => assert.fail("Invalid modes must refuse before sampling the path")),
  );
  assert.ok("success" in refusal && !refusal.success);
  assert.equal(refusal.errors[0]?.path, "$input.vehicle.suspension.pitch.frequency");
});

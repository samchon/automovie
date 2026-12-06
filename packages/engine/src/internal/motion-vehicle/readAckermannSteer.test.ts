import type { IAutoMovieMotionVehicle } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { readAckermannSteer } from "./readAckermannSteer";

describe("readAckermannSteer", () => {
  const wheelbase: number = 2.5;
  const halfTrack: number = 0.75;
  const DEG: number = Math.PI / 180;

  test("meets the Ackermann condition cot(outer) − cot(inner) = track / wheelbase", () => {
    const steer: IAutoMovieMotionVehicle.ISteer = readAckermannSteer(wheelbase, halfTrack, 0.1, 0.1, 1);
    const cot = (degrees: number): number => 1 / Math.tan(degrees * DEG);
    assert.ok(nclose(cot(steer.right) - cot(steer.left), (2 * halfTrack) / wheelbase, 1e-12));
    assert.ok(nclose(steer.mean, Math.atan(0.25) / DEG, 1e-12));
    assert.equal(steer.radius, 10);
  });

  test("mirrors a right turn with negative angles and the inner wheel on the right", () => {
    const left: IAutoMovieMotionVehicle.ISteer = readAckermannSteer(wheelbase, halfTrack, 0.1, 0.1, 1);
    const right: IAutoMovieMotionVehicle.ISteer = readAckermannSteer(wheelbase, halfTrack, -0.1, 0.1, 1);
    assert.equal(right.right, -left.left);
    assert.equal(right.left, -left.right);
    assert.equal(right.mean, -left.mean);
  });
});

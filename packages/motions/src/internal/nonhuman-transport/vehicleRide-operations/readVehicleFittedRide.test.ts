import assert from "node:assert/strict";
import { test } from "vitest";


import { VehicleRideFixture } from "../../test/motions/entity/internal/VehicleRideFixture";
import { readVehicleFittedRide } from "./readVehicleFittedRide";

const { close, path, square, state } = VehicleRideFixture;

test("binds the support once and fits each new live ground without rereading the path", () => {
  const sampledTrajectory: number[] = [];
  const sampledGround: number[] = [];
  const reader = readVehicleFittedRide(
    (second) => {
      sampledGround.push(second);
      return { height: (): number => 2 * second };
    },
    path((second) => {
      sampledTrajectory.push(second);
      return state(second);
    }),
    square,
    "residuals",
  );
  assert.ok(typeof reader === "function");

  for (const second of [0.25, 0.125, 0.25]) {
    const answer = reader(state(second), second);
    close(answer.placement.translation.x, 3);
    close(answer.placement.translation.y, 2 * second + 0.5);
    close(answer.placement.translation.z, 4);
    assert.deepEqual(answer.residuals, [0, 0, 0, 0]);
  }
  assert.deepEqual(sampledTrajectory, [0]);
  assert.deepEqual(sampledGround, [0, 0.25, 0.125, 0.25]);
});

test("places an axle pair and locates the empty support refusal", () => {
  const ground = () => ({ height: (): number => 0 });
  const pair = readVehicleFittedRide(
    ground,
    path(state),
    square.slice(0, 2),
    "placement",
  );
  assert.ok(typeof pair === "function");
  close(pair(state(0), 0).placement.translation.y, 0.5);
  assert.equal(pair(state(0), 0).residuals, undefined);

  const refusal = readVehicleFittedRide(ground, path(state), [], "placement");
  assert.ok(typeof refusal !== "function");
  assert.equal(refusal.success, false);
  assert.equal(refusal.errors[0]?.path, "$input.vehicle.samples");
  assert.equal(refusal.errors[0]?.value, 0);
});

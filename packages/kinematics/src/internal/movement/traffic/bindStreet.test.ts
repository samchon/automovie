import type { IAutoMovieMotionSpacingDriven as Traffic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindStreet } from "./bindStreet";

const occurrence = { root: "street", path: ["street"], iterations: [] };
const lane: Traffic.ILane = {
  id: "main", width: 3, limit: 5,
  trajectory: { start: { x: 0, z: 0, heading: 0 }, cruise: 3, startSpeed: 3, endSpeed: 3,
    legs: [{ kind: "straight", length: 50 }] },
};
const car: Traffic.IVehicle = { id: "a", lane: "main", distance: 3, speed: 3, start: 0, width: 2, length: 4 };
const street: Traffic = { type: "driven", start: 0, end: 4, lanes: [lane], vehicles: [car] };

test("following traffic brakes for a leader and preserves bumper order", () => {
  const leader = { ...car, id: "b", speed: 1, distance: 10 };
  const result = bindStreet(occurrence, { ...street, vehicles: [leader, car] }).value;
  assert.ok(result.success);
  const [front, rear] = result.value.bodies;
  assert.ok(rear!.rate(0)!.velocity.z < car.speed);
  for (const time of [4, 1, 0, 0.5, 3])
    assert.ok(front!.pose(time).root.position.z - rear!.pose(time).root.position.z >= 4);
  assert.ok(!bindStreet(occurrence, { ...street, vehicles: [car, { ...leader, distance: 6 }] }).value.success);
});

test("a red stop line holds until the exact off-grid green key", () => {
  const result = bindStreet(occurrence, { ...street, signals: [{
    lane: "main", distance: 3, lights: [{ time: 0, color: "red" }, { time: 1.25, color: "green" }],
  }] }).value;
  assert.ok(result.success);
  const body = result.value.bodies[0]!;
  assert.ok(body.pose(1.29).root.position.z > 3);
  assert.equal(body.pose(1.25).root.position.z, 3);
  assert.equal(body.rate(1.24)!.velocity.z, 0);
});

test("a clear adjacent lane allows a passing driver to complete a change", () => {
  assert.ok(lane.trajectory.kind !== "timed");
  const adjacent: Traffic.ILane = { ...lane, id: "pass",
    trajectory: { ...lane.trajectory, start: { x: -3, z: 0, heading: 0 } } };
  const result = bindStreet(occurrence, { ...street, lanes: [{ ...lane, left: "pass" }, adjacent],
    vehicles: [car, { ...car, id: "slow", distance: 10, speed: 0 }] }).value;
  assert.ok(result.success);
  const body = result.value.bodies[0]!;
  assert.ok(Math.abs(body.pose(1.5).root.position.x + 1.5) < 1e-12);
  assert.ok(Math.abs(body.pose(3).root.position.x + 3) < 1e-12);
});

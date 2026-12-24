import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionCourseAscent as Ascent, IAutoMovieMotionCourseStates as Course } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindEntity } from "../movement/bindEntity";
import { prepareEntityClock } from "../movement/prepareEntityClock";
import { prepareStates } from "./prepareStates";
import { zero } from "./zero";

test("the staged launch prepares its burns once and reads arbitrary times without reintegrating", () => {
  const stage = { dry: 1000, propellant: 100, thrust: 20000, impulse: 100 };
  const course: Ascent = { type: "ascent", pad: zero(), start: 0.25, stages: [stage],
    payload: 20, heading: 90, pitchTime: 1, pitch: 15 };
  let reads = 0;
  Object.defineProperty(stage, "thrust", { get() { ++reads; return 20000; } });
  const clock = prepareEntityClock({ type: "entity", course });
  assert.ok(clock);
  const setup = reads;
  const body = bindEntity({ ...clock, ascent: structuredClone(clock.ascent) }, null)!;
  assert.equal(body.root!(1).position.x, 0);
  assert.ok(body.root!(4).position.x > 0);
  assert.ok(Math.abs(clock.end - 0.25 - 100 * 100 * 9.80665 / 20000) < 1e-12);
  assert.deepEqual(clock.instants.map((row) => row.name), ["ignition", "pitch", "burnout1", "separation1"]);
  for (let i = 100; i >= 0; --i) assert.ok(body.rate!(1 + 0.04 * i)!.velocity.y > 0);
  assert.ok(setup > 0);
  assert.equal(reads, setup);
  assert.equal(prepareEntityClock({ type: "entity", course: { ...course, stages: [{ ...stage, thrust: 100 }] } }), null);
});

test("slew holds its origin, follows the shorter arc and stops under its limits", () => {
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const course: Course = { type: "states", start: 0.2, limits: { rate: 35, acceleration: 50, jerk: 100 },
    states: [{ time: 0, position: zero(), rotation: yaw(0) }, { position: zero(), rotation: yaw(-270) }] };
  const plan = prepareStates(course)!;
  const middle = plan.at((plan.start + plan.end) / 2);
  assert.ok(Math.abs(middle.angularVelocity.y - 35 * Q.DEG2RAD) < 1e-12);
  assert.deepEqual(middle.transform.position, zero());
  assert.ok(Q.angle(middle.transform.rotation, yaw(45)) < 1e-7);
  assert.ok(Q.angle(plan.at(plan.end).transform.rotation, yaw(90)) < 1e-7);
  assert.equal(plan.at(plan.end).angularVelocity.y, 0);
  assert.equal(prepareStates({ ...course, limits: { ...course.limits, jerk: 0 } }), null);
});

test("a powered landing admits the entire thrust envelope and settles at the pad", () => {
  const course: Course = { type: "states", pull: { type: "uniform", gravity: 9.81 },
    limits: { minimum: 0, maximum: 20, tilt: 20 }, states: [
      { time: 0, position: { ...zero(), y: 3 }, velocity: { ...zero(), y: -2 } },
      { time: 3, position: zero(), velocity: zero() },
    ] };
  const plan = prepareStates(course)!;
  assert.equal(plan.at(0).velocity.y, -2);
  assert.ok(plan.at(1.5).transform.position.y > 0);
  assert.deepEqual(plan.at(3).transform.position, zero());
  assert.deepEqual(plan.at(4).velocity, zero());
  assert.equal(prepareStates({ ...course, limits: { ...course.limits, maximum: 10 } }), null);
});

test("docking coasts to the corridor then closes monotonically at the specified terminal speed", () => {
  const axis = { ...zero(), z: -1 };
  const course: Course = { type: "states", pull: { type: "orbital", rate: 0.001 }, states: [
    { time: 0, position: { x: 2, y: 0, z: -14 }, velocity: zero() },
    { time: 5, position: zero(), approach: { axis, distance: 5, speed: 0.25 } },
    { time: 12, position: zero(), approach: { axis, distance: 0, speed: 0.25 } },
  ] };
  const plan = prepareStates(course)!;
  assert.ok(Math.abs(plan.at(5 - 1e-8).transform.position.z + 5) < 1e-7);
  assert.equal(plan.at(5).transform.position.z, -5);
  assert.ok(plan.at(9).velocity.z > 0);
  assert.equal(plan.at(12).velocity.z, 0.25);
  assert.deepEqual(plan.at(12).transform.position, zero());
  assert.equal(prepareStates({ ...course, states: course.states.map((s) => s.approach ?
    { ...s, approach: { ...s.approach, speed: 3 } } : s) }), null);
});

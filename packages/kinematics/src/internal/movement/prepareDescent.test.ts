import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionCourseStates as Course } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { planTrajectory } from "../motion-path/timing/planTrajectory";
import { bindEntity } from "./bindEntity";
import { prepareEntityClock } from "./prepareEntityClock";

test("a banked turn reads the existing flight trajectory once per request and respects the bank limit", () => {
  const trajectory = { start: { x: 0, z: -10, heading: 0 }, time: 0, cruise: 8, startSpeed: 8, endSpeed: 8,
    legs: [{ kind: "turn" as const, radius: 16, angle: 65 }] };
  const result = planTrajectory(trajectory);
  assert.ok(result.success);
  const source = { type: "entity" as const, course: { type: "trajectory" as const, bank: 30, trajectory } };
  let reads = 0;
  const path = { ...result.value, at(t: number) { ++reads; return result.value.at(t); } };
  const clock = prepareEntityClock(source, path);
  assert.ok(clock);
  assert.equal(prepareEntityClock({ ...source, course: { ...source.course, bank: 20 } }, path), null);
  const body = bindEntity(clock, null, undefined, { trajectory: path })!;
  assert.equal(reads, 0);
  const entry = body.rate!(0)!;
  assert.equal(reads, 1);
  assert.equal(entry.acceleration.x, 4);
  assert.equal(entry.angularVelocity.y, 0.5);
  const up = Q.rotateVector(entry.transform.rotation, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(up.x / up.y - 4 / 9.80665) < 1e-12);
  const direct = bindEntity(prepareEntityClock(source)!, null)!;
  assert.ok(Q.angle(direct.root!(1).rotation, body.root!(1).rotation) < 1e-7);
  assert.equal(reads, 2);
});

test("autorotation retains the four keyed states and refuses any rising rate control", () => {
  const states = [[0, -3, 5, 2, -1, 0], [2, 1, 2, 2, -2, -20], [3, 2.5, 0.5, 1, -1, -8],
    [4, 3, 0, 0, -0.25, 0]] as const;
  const course: Course = { type: "states", pull: { type: "uniform" },
    states: states.map(([time, x, y, vx, vy, pitch]) => ({ time, position: { x, y, z: 0 },
      velocity: { x: vx, y: vy, z: 0 }, heading: 90, pitch })) };
  const clock = prepareEntityClock({ type: "entity", course });
  assert.ok(clock);
  assert.deepEqual(clock.instants.map(({ name }) => name), ["entry", "flare", "cushion", "touchdown"]);
  const body = bindEntity(structuredClone(clock), null)!;
  for (const key of course.states) {
    const sample = body.rate!(key.time!)!;
    assert.deepEqual(sample.transform.position, key.position);
    assert.deepEqual(sample.velocity, key.velocity);
  }
  assert.equal(body.rate!(1)!.velocity.x, 2);
  assert.equal(prepareEntityClock({ type: "entity", course: { ...course, states: course.states.map((key, i) =>
    i === 2 ? { ...key, velocity: { x: 1, y: -5, z: 0 } } : key) } }), null);
});

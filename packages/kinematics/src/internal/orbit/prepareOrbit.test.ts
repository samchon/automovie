import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieMotionCourseOrbit as Orbit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindEntity } from "../movement/bindEntity";
import { prepareEntityClock } from "../movement/prepareEntityClock";
import { prepareOrbit } from "./prepareOrbit";

const elements = { semiMajor: 20, eccentricity: 0, inclination: 0, node: 0, periapsis: 0, anomaly: 0 };
const course: Orbit = { type: "orbit", epoch: 1, mu: 160, entry: elements };
const position = { x: 0, y: 0, z: 20 };
const velocity = { x: Math.sqrt(8), y: 0, z: 0 };

test("elements and state preserve a circular coast and bind the axes once for random seeks", () => {
  for (const entry of [elements, { position, velocity }]) {
    const data = prepareEntityClock({ type: "entity", course: { ...course, entry } });
    assert.ok(data);
    const clock = structuredClone(data);
    const axes = clock.orbit!.axes;
    let reads = 0;
    Object.defineProperty(clock.orbit!, "axes", { get() { ++reads; return axes; } });
    const body = bindEntity(clock, null)!;
    const quarter = 10 * Math.PI / velocity.x;
    assert.equal(clock.instants[0]!.time, 1);
    assert.ok(Math.abs(clock.instants[1]!.time - (1 + 2 * quarter)) < 1e-12);
    for (let n = 1024; n >= 0; n--) {
      const sample = body.rate!(1 + (4 * n + 1) * quarter)!;
      assert.ok(V.length(V.subtract(sample.transform.position, { x: 20, y: 0, z: 0 })) < 1e-10);
      assert.ok(Math.abs(sample.velocity.z + velocity.x) < 1e-12);
      assert.ok(Math.abs(sample.acceleration.x + 0.4) < 1e-12);
      assert.ok(Math.abs(sample.angularVelocity.y - velocity.x / 20) < 1e-12);
    }
    assert.equal(reads, 1);
  }
});

test("tilted elliptic and hyperbolic coasts conserve energy and angular momentum", () => {
  for (const [semiMajor, eccentricity] of [[20, 0.6], [-20, 1.5]] as const) {
    const entry = { ...elements, semiMajor, eccentricity, inclination: 65, node: 12, periapsis: 42, anomaly: -30 };
    const clock = prepareEntityClock({ type: "entity", course: { ...course, entry } });
    assert.ok(clock);
    const body = bindEntity(clock, null)!;
    const initial = body.rate!(1)!;
    const h = V.cross(initial.transform.position, initial.velocity);
    for (const t of [10, 101, 1]) {
      const sample = body.rate!(t)!;
      const p = sample.transform.position;
      const v = sample.velocity;
      assert.ok(Math.abs(V.dot(v, v) / 2 - course.mu / V.length(p) + course.mu / (2 * semiMajor)) < 1e-12);
      assert.ok(V.length(V.subtract(V.cross(p, v), h)) < 1e-10);
    }
  }
});

test("radial, parabolic and unreachable states cannot define a coast", () => {
  for (const entry of [{ position, velocity: position }, { position, velocity: { ...velocity, x: 4 } },
    { ...elements, eccentricity: 1 }, { ...elements, semiMajor: -20, eccentricity: 2, anomaly: 150 }])
    assert.equal(prepareOrbit({ ...course, entry }), null);
});

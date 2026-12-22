import { nclose, qclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";
import type {
  IAutoMovieHeightRule,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFlightBody } from "./IFlightBody";
import type { IFloor } from "./IFloor";
import { prepareTrajectory } from "./prepareTrajectory";

const zero = { x: 0, y: 0, z: 0 };
const rotation = { x: 0, y: 0, z: 0, w: 1 };
const radius: number = 0.25;
const floorY: number = 1;
const centre = { x: 0.5, y: 0, z: 0 };
const launch: IAutoMovieMotionPropLaunch = {
  prop: "ball", time: 1, rotation, velocity: zero, sphere: { radius, centre },
  point: { x: 0, y: floorY + radius + Gravity.STANDARD / 2, z: 0 },
};
const release: Reader.IInteraction = {
  id: "drop", kind: "release", source: "scriptedCue", object: "ball", target: null, actor: "player",
  filmSecond: 4, point: launch.point, normal: null, velocity: zero, exit: null, impulse: null, force: null,
  reaction: null, occurrence: null, actionIndex: 0, mass: 1,
};

/** @param startX Where the ball's centre starts, which the first search must cover. */
function court(inside: boolean = true, slopeX: number = 0, startX: number = centre.x) {
  let reads: number = 0;
  const rule: IAutoMovieHeightRule = slopeX === 0 ? { kind: "constant", value: floorY }
    : { kind: "plane", originHeight: floorY, slopeX, slopeZ: 0 };
  const floor: IFloor = {
    within(bound) {
      reads++;
      if (reads === 1) assert.ok(bound.min.x <= startX - radius && bound.max.x >= startX + radius);
      assert.ok(bound.max.x - bound.min.x >= 2 * radius);
      return { success: true, value: [{
        id: "court", entryId: "court", partId: null, anchored: true, material: "concrete",
        frame: { position: zero, rotation }, bounds: {
          min: { x: -10, y: floorY, z: -10 }, max: { x: 10, y: floorY, z: 10 },
        },
        geometry: { kind: "ground", spaceId: "gym", surfaceId: "court", key: "court",
          rule, holes: [],
          boundary: [{ x: -10, z: -10 }, { x: 10, z: -10 }, { x: 10, z: 10 }, { x: -10, z: 10 }] },
      }] };
    },
    at({ x }) {
      reads++;
      return { success: true, value: inside ? {
        spaceId: "gym", surfaceId: "court", height: floorY + slopeX * x, risePerX: slopeX, risePerZ: 0, facets: [],
        availableStart: null, material: "concrete", acoustic: null,
      } : null };
    },
  };
  return { floor, reads: () => reads };
}

function body(restitution?: number): IFlightBody {
  return { body: { mass: 1, centerOfMass: centre, restitution }, sphere: launch.sphere };
}

test("still-air drag preserves vertical terminal speed across seeks and refuses ballistic contacts", () => {
  const terminal: number = 5;
  const drag = { coefficient: 1, area: 2 * Gravity.STANDARD / (Air.AIR_DENSITY * terminal ** 2) };
  const medium: IFlightBody = { body: { mass: 1, centerOfMass: centre, drag }, sphere: launch.sphere };
  const falling = { ...launch, velocity: { ...zero, y: -terminal } };
  const result = prepareTrajectory(falling, medium, release, 6);
  assert.ok(result.success);
  for (const filmSecond of [6, 4, 5.25, 5, 4.75]) {
    const sample = result.value.read({ filmSecond });
    assert.ok(nclose(sample.position.y, launch.point.y - terminal * (filmSecond - 4), 1e-10));
    assert.ok(nclose(sample.velocity.y, -terminal, 1e-10));
  }
  assert.ok(!prepareTrajectory(falling, medium, release, 6, court().floor).success);
  const absorbing = { ...medium, body: { ...medium.body!, restitution: 0 } };
  const stopped = prepareTrajectory(falling, absorbing, release, 6, court().floor);
  assert.ok(stopped.success);
  const hit = stopped.value.interactions[1]!;
  assert.equal(hit.outcome, "stick");
  assert.ok(nclose(hit.filmSecond, release.filmSecond + Gravity.STANDARD / (2 * terminal), 1e-10));
  assert.ok(nclose(stopped.value.read({ filmSecond: hit.filmSecond, side: "left" }).velocity.y, -terminal, 1e-10));
  assert.ok(vclose(stopped.value.read({ filmSecond: 6 }).position, { x: 0, y: floorY + radius, z: 0 }, 1e-12));
  assert.ok(!prepareTrajectory(falling, { body: { mass: 0, centerOfMass: centre, drag } }, release, 6).success);
});

test("dragged rebounds leave the floor before descending to a second impact", () => {
  const terminal = 5;
  const drag = { coefficient: 1, area: 2 * Gravity.STANDARD / (Air.AIR_DENSITY * terminal ** 2) };
  const medium: IFlightBody = { body: { mass: 1, centerOfMass: centre, drag, restitution: 1 } };
  const falling = { ...launch, point: { ...zero, y: floorY + radius }, velocity: { ...zero, y: -terminal } };
  const result = prepareTrajectory(falling, medium, release, 5, court().floor);
  assert.ok(result.success);
  const { interactions, read } = result.value;
  assert.equal(interactions.length, 3);
  assert.equal(interactions[1]!.filmSecond, 4);
  const time = interactions[2]!.filmSecond;
  // For v' = -g - k |v| v, ascent uses tan and descent uses tanh.
  // The integrated trajectory's error budget is 1e-4 m per second of flight.
  const scale = terminal / Gravity.STANDARD;
  assert.ok(nclose(time, 4 + scale * (Math.atan(1) + Math.asinh(1)), 1e-4 / terminal));
  assert.ok(nclose(read({ filmSecond: time, side: "left" }).velocity.y, -terminal / Math.SQRT2, 1e-4));
  assert.ok(nclose(read({ filmSecond: time }).velocity.y, terminal / Math.SQRT2, 1e-4));
  assert.ok(read({ filmSecond: 4 + scale * Math.atan(1) }).position.y > floorY + radius);
  assert.ok(!prepareTrajectory(falling, medium, release, 5, court(false).floor).success);
});

test("the absorbing floor retains the origin above a measured surface after the incoming limit", () => {
  const { floor, reads } = court();
  const result = prepareTrajectory(launch, body(0), release, 7, floor);
  assert.ok(result.success);
  const { read, interactions } = result.value;
  assert.equal(interactions.length, 2);
  assert.ok(nclose(interactions[1]!.filmSecond, 5, 1e-12));
  assert.ok(vclose(interactions[1]!.point!, { x: 0.5, y: 1, z: 0 }, 1e-12));
  assert.equal(interactions[1]!.impulse, null);
  assert.ok(vclose(read({ filmSecond: 7 }).position, { x: 0, y: 1.25, z: 0 }, 1e-12));
  assert.ok(nclose(read({ filmSecond: 5, side: "left" }).velocity.y, -Gravity.STANDARD, 1e-12));
  assert.ok(vclose(read({ filmSecond: 5 }).velocity, zero, 0));
  assert.equal(reads(), 2);
});

test("elastic returns conserve height and terminal contact emits no event", () => {
  const { floor, reads } = court();
  const result = prepareTrajectory(launch, body(1), release, 9, floor);
  assert.ok(result.success);
  const { read, interactions } = result.value;
  assert.equal(interactions.length, 3);
  const prepared: number = reads();
  for (const filmSecond of [8, 6, 8, 4])
    assert.ok(vclose(read({ filmSecond }).position, launch.point, 1e-12));
  assert.ok(nclose(read({ filmSecond: 7, side: "left" }).velocity.y, -Gravity.STANDARD, 1e-12));
  assert.ok(nclose(read({ filmSecond: 7, side: "right" }).velocity.y, Gravity.STANDARD, 1e-12));
  assert.equal(reads(), prepared);
});

test("no implicit restitution or invented floor extension", () => {
  for (const result of [
    prepareTrajectory(launch, body(), release, 6, court().floor),
    prepareTrajectory(launch, body(1), release, 6, court(false).floor),
  ]) {
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.producer, "motion.flight");
  }
});

test("shrinking returns come to rest at the sum of their geometric series", () => {
  const result = prepareTrajectory(launch, body(0.5), release, 8, court().floor);
  assert.ok(result.success);
  const { read, interactions } = result.value;
  const contacts = interactions.slice(1);
  // The first fall takes one second. The hop after contact k takes 2 / 2^k
  // seconds, so the whole series ends two seconds after the first contact.
  for (const [k, { filmSecond }] of contacts.entries())
    assert.ok(nclose(filmSecond, 7 - 2 / 2 ** k, 1e-9));
  assert.deepEqual([...new Set(contacts.map(({ outcome }) => outcome))], ["bounce", "stick"]);
  // Nothing higher than a millimetre is left out at the last contact.
  const last = contacts.at(-1)!;
  assert.ok((last.velocity!.y / 2) ** 2 / (2 * Gravity.STANDARD) < 0.001);
  assert.ok((contacts.at(-2)!.velocity!.y / 2) ** 2 / (2 * Gravity.STANDARD) >= 0.001);
  assert.ok(vclose(read({ filmSecond: 8 }).position, { x: 0, y: floorY + radius, z: 0 }, 1e-12));
  assert.ok(vclose(read({ filmSecond: 8 }).velocity, zero, 0));
});

/** A solid ball on the court with sliding friction and no measured loss once it rolls. */
function rolling(resistance: number | undefined): IFlightBody {
  return {
    body: { mass: 1, centerOfMass: centre, restitution: 0.5, contact: { rolling: resistance } }, sphere: launch.sphere,
    inertia: () => ({ success: true, value: 2 / 5 }),
    friction: () => ({ success: true, value: 0.7 }),
  };
}

test("a sliding solid ball gives up two sevenths of its speed and then rolls on", () => {
  const point = { x: 0, y: floorY + radius, z: 0 };
  const velocity = { x: 1.4, y: 0, z: 0 };
  const cast = (speed: number, resistance: number | undefined) => prepareTrajectory(
    { ...launch, point, velocity: { ...velocity, x: speed } }, rolling(resistance), { ...release, point }, 6, court().floor);
  const result = cast(1.4, 0);
  assert.ok(result.success);
  assert.equal(result.value.interactions.at(-1)!.outcome, "roll");
  // Friction acts for 2 v / (7 mu g) seconds, at the mean of both speeds.
  const slide = 2 * 1.4 / (7 * 0.7 * Gravity.STANDARD);
  const end = result.value.read({ filmSecond: 6 });
  assert.ok(vclose(end.velocity, { x: 1, y: 0, z: 0 }, 1e-9));
  const { x, y, z } = V.add(end.position, Q.rotateVector(end.rotation!, centre));
  assert.ok(vclose({ x, y, z }, { x: centre.x + 1.2 * slide + (2 - slide), y: floorY + radius, z: 0 }, 1e-9));
  // The roll would leave the ten metres of court, or never states when it stops.
  assert.ok(!cast(14, 0).success);
  const unmeasured = cast(1.4, undefined);
  assert.ok(!unmeasured.success);
  assert.equal(unmeasured.errors[0]!.kind, "reference");
});

test("a solid ball rolls down a slope with five sevenths of the pull along it", () => {
  // The slope falls 3 in 4, so its normal is (0.6, 0.8) and its pull 0.6 g.
  const middle = { x: centre.x + 0.6 * radius, y: floorY - 0.75 * centre.x + 0.8 * radius, z: 0 };
  const point = V.subtract(middle, centre);
  const result = prepareTrajectory({ ...launch, point }, rolling(0), { ...release, point }, 5,
    court(true, -0.75, middle.x).floor);
  assert.ok(result.success);
  const speed = 5 / 7 * 0.6 * Gravity.STANDARD;
  const end = result.value.read({ filmSecond: 5 });
  assert.ok(vclose(end.velocity, { x: 0.8 * speed, y: -0.6 * speed, z: 0 }, 1e-9));
  assert.ok(vclose(V.add(end.position, Q.rotateVector(end.rotation!, centre)),
    { x: middle.x + 0.4 * speed, y: middle.y - 0.3 * speed, z: 0 }, 1e-9));
});

test("a nose that follows the velocity turns in the plane of the flight", () => {
  const velocity = { x: 0, y: Gravity.STANDARD, z: Gravity.STANDARD };
  const tilt = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const result = prepareTrajectory({ prop: "dart", time: 1, point: zero, rotation: tilt(-45), velocity,
    attitude: { kind: "velocity" } }, { body: null }, release, 6);
  assert.ok(result.success);
  // The flight levels out after one second and falls at 45 degrees after two.
  for (const [after, degrees] of [[2, 45], [0, -45], [1, 0]] as const)
    assert.ok(qclose(result.value.read({ filmSecond: 4 + after }).rotation!, tilt(degrees), 1e-12));
});

test("oblique returns read the actual finish and solid inertia once, retaining spin across impacts", () => {
  let pairs: number = 0;
  let moments: number = 0;
  const velocity = { x: 1.4, y: 0, z: 0 };
  const source: IFlightBody = {
    body: { mass: 1, centerOfMass: centre, restitution: 1, kineticFriction: 0, friction: 0 },
    sphere: launch.sphere,
    inertia() {
      moments++;
      return { success: true, value: 2 / 5 };
    },
    friction(surface) {
      pairs++;
      assert.equal(surface.material, "concrete");
      return { success: true, value: 0.7 };
    },
  };
  const result = prepareTrajectory({ ...launch, velocity }, source, { ...release, velocity }, 8, court().floor);
  assert.ok(result.success);
  // With a solid sphere, no slip partitions the 1.4 m/s into 1 m/s of
  // translation and 0.4 m/s of tangential impulse per unit mass. The next
  // bounce has matching surface velocities and cannot spend that slip again.
  const { read, interactions } = result.value;
  assert.equal(interactions.length, 3);
  assert.ok(nclose(read({ filmSecond: 7 }).velocity.x, 1, 1e-12));
  assert.ok(nclose(read({ filmSecond: 5 }).velocity.x, 1, 1e-12));
  assert.ok(nclose(read({ filmSecond: 5, side: "left" }).velocity.x, 1.4, 1e-12));
  assert.equal(pairs, 1);
  assert.equal(moments, 1);
});

test("an initially stationary support needs neither restitution nor an impact receipt", () => {
  const point = { x: 0, y: floorY + radius, z: 0 };
  const result = prepareTrajectory({ ...launch, point }, body(), { ...release, point }, 6, court().floor);
  assert.ok(result.success);
  assert.equal(result.value.interactions.length, 1);
  assert.ok(vclose(result.value.read({ filmSecond: 6 }).position, point, 0));
});

test("a vertical elastic series beyond array capacity refuses before expanding the returns", () => {
  const { floor, reads } = court();
  const result = prepareTrajectory(launch, body(1), release, 2 ** 34, floor);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.kind, "range");
  assert.equal(reads(), 2);
});

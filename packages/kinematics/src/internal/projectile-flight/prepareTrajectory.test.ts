import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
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

function court(inside: boolean = true) {
  let reads: number = 0;
  const floor: IFloor = {
    within(bound) {
      reads++;
      assert.ok(bound.min.x <= centre.x - radius && bound.max.x >= centre.x + radius);
      return { success: true, value: [{
        id: "court", entryId: "court", partId: null, anchored: true, material: null,
        frame: { position: zero, rotation }, bounds: {
          min: { x: -10, y: floorY, z: -10 }, max: { x: 10, y: floorY, z: 10 },
        },
        geometry: { kind: "ground", spaceId: "gym", surfaceId: "court", key: "court",
          rule: { kind: "constant", value: floorY }, holes: [],
          boundary: [{ x: -10, z: -10 }, { x: 10, z: -10 }, { x: 10, z: 10 }, { x: -10, z: 10 }] },
      }] };
    },
    at() {
      reads++;
      return { success: true, value: inside ? {
        spaceId: "gym", surfaceId: "court", height: floorY, risePerX: 0, risePerZ: 0, facets: [],
        availableStart: null, material: null, acoustic: null,
      } : null };
    },
  };
  return { floor, reads: () => reads };
}

function body(restitution?: number): IFlightBody {
  return { body: { mass: 1, centerOfMass: centre, restitution }, sphere: launch.sphere };
}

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

test("no implicit restitution, invented floor extension or settling threshold", () => {
  for (const result of [
    prepareTrajectory(launch, body(), release, 6, court().floor),
    prepareTrajectory(launch, body(1), release, 6, court(false).floor),
    prepareTrajectory(launch, body(0.5), release, 8, court().floor),
  ]) {
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.producer, "motion.flight");
  }
});

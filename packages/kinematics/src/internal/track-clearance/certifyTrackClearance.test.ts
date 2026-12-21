import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerTrackClearance as Clearance,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { certifyTrackClearance } from "./certifyTrackClearance";

const identity: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const sphere: IAutoMoviePhysicalShape = {
  kind: "sphere", radius: 0.05, material: "skin", id: "foot", transform: identity,
};

// A half turn in a shortened final interval. The foot traces a unit
// semicircle about the Y axis, passing the obstacle at a quarter turn of time.
function input(x: number, z: number): Clearance.IInput {
  return {
    group: 1,
    track: {
      fps: 1, frames: 2, duration: 0.8,
      orders: [["prop"], ["hips", "leftFoot"]],
      figures: [{ bones: [] }, { bones: [
        { bone: "hips", parent: null }, { bone: "leftFoot", parent: "hips" },
      ] }],
      values: new Int16Array([
        0, 0, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 0, 0, 32767, 1000, 0, 0, 0, 0, 0, 32767,
        0, 0, 0, 0, 0, 0, 32767, 0, 0, 0, 0, 32767, 0, 0, -1000, 0, 0, 0, 32767, 0, 0,
      ]),
    },
    segments: [{ bone: "leftFoot", offset: identity.position, rotation: identity.rotation, shapes: [sphere] }],
    obstacles: [{ subject: "marker", shapes: [sphere], pose: { ...identity, position: { x, y: 0, z } } }],
    allowance: 0,
  };
}

test("finds a penetration missed by both keys and the midpoint", () => {
  const data = input(-Math.SQRT1_2, Math.SQRT1_2);
  const result = certifyTrackClearance(data);
  assert.ok(result.success);
  const hit = result.value.penetrations[0]!;
  assert.equal(hit.subject, "marker");
  assert.equal(hit.bone, "leftFoot");
  assert.ok(nclose(hit.time, 0.2, 1e-12));
  assert.ok(nclose(hit.distance, -0.1, 1e-12));
  const clipped = certifyTrackClearance({ ...data, from: 0.4 });
  assert.ok(clipped.success);
  assert.deepEqual(clipped.value.penetrations, []);
  assert.deepEqual(clipped.value.uncertified, []);
});

test("reports the clipped unresolved span and checks a terminal point", () => {
  const small = certifyTrackClearance({ ...input(-1, 0), finest: 1, from: 0.1, to: 0.7 });
  assert.ok(small.success);
  assert.equal(small.value.uncertified.length, 1);
  const span = small.value.uncertified[0]!;
  assert.ok(nclose(span.from, 0.1, 1e-12) && nclose(span.to, 0.7, 1e-12) && span.bound < 0);
  const point = certifyTrackClearance({ ...input(0, -1), from: 0.8 });
  assert.ok(point.success);
  assert.ok(nclose(point.value.penetrations[0]!.time, 0.8, 1e-12));
});

test("refuses absent bones, cyclic hierarchy, invalid clock and subdivision budget", () => {
  const data = input(0, 0);
  const track = data.track;
  assert.ok(!certifyTrackClearance({ ...data, finest: 3 }).success);
  assert.ok(!certifyTrackClearance({ ...data, track: { ...track, duration: 0 } }).success);
  assert.ok(!certifyTrackClearance({ ...data, segments: [{ ...data.segments[0]!, bone: "leftToes" }] }).success);
  assert.ok(!certifyTrackClearance({ ...data, track: { ...track, figures: [{ bones: [] }, {
    bones: [{ bone: "hips", parent: "leftFoot" }, { bone: "leftFoot", parent: "hips" }],
  }] } }).success);
});

test("does not claim a narrow-phase witness when the arc clears a remote solid", () => {
  const result = certifyTrackClearance(input(0, 0));
  assert.ok(result.success);
  assert.deepEqual(result.value, { intervals: 1, penetrations: [], uncertified: [], least: null });
});

import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySpace as Space,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { planWalkableRoute } from "./planWalkableRoute";
import { prepareTravelTrack } from "./prepareTravelTrack";
import { prepareWindowTravel } from "./prepareWindowTravel";

const pt = (x: number, z: number) => ({ x, y: 0, z });

const floor = {
  area: {
    outer: Space.footprintRing([pt(-4, -2), pt(4, -2), pt(4, 8), pt(-4, 8)]),
    holes: [],
  },
  obstacles: [{ footprint: [pt(-1, 2), pt(1, 2), pt(1, 4), pt(-1, 4)] }],
  clearance: 0.5,
};

const entry = { position: pt(0, 0), rotation: Q.identity() };
const measure = { hipHeight: 0.9, thigh: 0.4, shank: 0.4, stature: 1.75, shoulderHalfWidth: 0.2, upperArmRadius: 0.05 };

function walkerRig(observe: () => void): IRig {
  const skeleton: IAutoMovieSkeleton = {
    id: "walker",
    bones: [
      { bone: "hips", parent: null, constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: 0.9, z: 0 } } },
      { bone: "leftUpperLeg", parent: "hips", constraint: null, rest: { ...Transform.identity(), translation: { x: 0.1, y: 0, z: 0 } } },
      { bone: "leftLowerLeg", parent: "leftUpperLeg", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: -0.4, z: 0 } } },
      { bone: "leftFoot", parent: "leftLowerLeg", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: -0.4, z: 0 } } },
      { bone: "rightUpperLeg", parent: "hips", constraint: null, rest: { ...Transform.identity(), translation: { x: -0.1, y: 0, z: 0 } } },
      { bone: "rightLowerLeg", parent: "rightUpperLeg", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: -0.4, z: 0 } } },
      { bone: "rightFoot", parent: "rightLowerLeg", constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: -0.4, z: 0 } } },
    ],
  };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return {
    human: true,
    skeleton,
    sites: new Map(),
    parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    resolve(pose) {
      observe();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

test("planWalkableRoute routes around an obstacle with clearance and binds once across seeks", () => {
  const planned = planWalkableRoute(pt(0, 0), [pt(0, 6)], floor, measure);
  assert.ok(planned.feasible);
  assert.ok(planned.waypoints.length >= 2, "route must detour around the central obstacle");
  assert.deepEqual(planned.waypoints.at(-1), pt(0, 6));
  for (const wp of planned.waypoints) {
    assert.ok(!(Math.abs(wp.x) < 1.5 - 1e-3 && wp.z > 1.5 + 1e-3 && wp.z < 4.5 - 1e-3),
      `waypoint (${wp.x}, ${wp.z}) enters obstacle clearance band`);
  }
  const phases = {
    seconds: 12,
    spans: [0, 12],
    events: [],
    instants: [{ name: "move", filmSecond: 0 }, { name: "hold", filmSecond: 12 }],
  };
  const part = { type: "stepLocomote", props: { mode: "walk", start: "move", end: "hold", path: [pt(0, 6)], within: floor } } as const;
  const bound = prepareWindowTravel(part, phases, entry, measure, { performer: "walker", act: "navigate", instance: 1 });
  assert.ok(bound.success);
  assert.equal(bound.value.clock.refusal, undefined);
  assert.ok(V.distance(bound.value.clock.exit.position, pt(0, 6)) < 1e-9);
  let reads = 0;
  const track = prepareTravelTrack(bound.value.clock, walkerRig(() => ++reads));
  assert.ok(track.success);
  for (let i = 64; i >= 0; --i) {
    const pose = track.value.at(bound.value.clock.seconds * i / 64);
    assert.ok(Number.isFinite(pose.root.position.z));
  }
  assert.equal(reads, 1);
});

test("blocked navigate destination returns a moving prefix and structured motion witness", () => {
  const phases = {
    seconds: 3.2,
    spans: [0, 3, 0.2],
    events: [],
    instants: [{ name: "move", filmSecond: 0 }, { name: "hold", filmSecond: 3 }, { name: "end", filmSecond: 3.2 }],
  };
  const part = {
    type: "stepLocomote",
    props: { mode: "walk", start: "move", end: "hold", path: [pt(0, 3)], within: floor },
  } as const;
  const bound = prepareWindowTravel(part, phases, entry, measure, { performer: "walker", act: "navigate", instance: 1 });
  assert.ok(bound.success);
  const { clock } = bound.value;
  assert.ok(clock.refusal);
  assert.equal(clock.refusal.motion.domain, "motion");
  assert.equal(clock.refusal.motion.performer, "walker");
  assert.equal(clock.refusal.motion.axis, "path");
  assert.equal(clock.refusal.motion.feasible, null);
  assert.equal(clock.refusal.motion.location?.subject, "walker");
  assert.ok(clock.refusal.motion.location?.point !== undefined);
  assert.ok(Math.abs(clock.refusal.motion.location.point.z - 2) < 1e-3);
  assert.ok(clock.exit.position.z > 1.4 && clock.exit.position.z < 1.6);
  assert.ok(clock.seconds > 0 && clock.seconds < 3);
  const track = prepareTravelTrack(clock, walkerRig(() => {}));
  assert.ok(track.success);
  const startZ = track.value.at(0).root.position.z;
  const endZ = track.value.at(clock.seconds).root.position.z;
  assert.ok(endZ - startZ > 1.4 && endZ - startZ < 1.6);
});

test("planWalkableRoute requires authored clearance or measured body width and never invents a fallback", () => {
  const { clearance: _omitted, ...unmeasuredFloor } = floor;
  const refused = planWalkableRoute(pt(0, 0), [pt(0, 6)], unmeasuredFloor, {});
  assert.equal(refused.feasible, false);
  const measured = planWalkableRoute(pt(0, 0), [pt(0, 6)], unmeasuredFloor, {
    shoulderHalfWidth: 0.2, upperArmRadius: 0.05, stature: 1.75,
  });
  assert.equal(measured.feasible, true);
});

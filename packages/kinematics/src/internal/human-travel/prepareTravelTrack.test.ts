import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanWalkParams,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { boundHuman } from "../performance/boundHuman";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import type { IRig } from "../performance/retainedRigs";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelPose } from "./ITravelPose";
import { prepareTravelClock } from "./prepareTravelClock";
import { prepareTravelTrack } from "./prepareTravelTrack";
import { prepareWindowTravel } from "./prepareWindowTravel";

const entry: IAutoMovieRigidTransform = {
  position: { x: 2, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const steps: IAutoMovieMotionHumanWalkParams.ISteps = {
  lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04,
};
// Unit-scale poses with a quaternion transform, a cubic and a square root.
const rounding: number = 1e-14;

function plan(distance: number, input: typeof steps): ITravelClock {
  const result: ReturnType<typeof prepareTravelClock> = prepareTravelClock({
    entry, part: { type: "travel", props: {
      start: "start", end: "end", steps: input, arrivalFacing: "path",
      target: { type: "world", transform: { ...entry, position: { ...entry.position, z: distance } } },
    } },
  });
  assert.ok(result.success);
  return result.value;
}

function rig(measure: () => void): IRig {
  function segment(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  const skeleton: IAutoMovieSkeleton = { id: "walker", bones: [
    segment("hips", null, 0, 0.9),
    segment("leftUpperLeg", "hips", 0.1, 0), segment("leftLowerLeg", "leftUpperLeg", 0, -0.4),
    segment("leftFoot", "leftLowerLeg", 0, -0.4),
    segment("rightUpperLeg", "hips", -0.11, 0), segment("rightLowerLeg", "rightUpperLeg", 0, -0.4),
    segment("rightFoot", "rightLowerLeg", 0, -0.42),
  ] };
  const resolve: ReturnType<typeof K.prepareResolvePose> =
    K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return {
    human: true, skeleton, sites: new Map(),
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent] as const)),
    resolve(pose) {
      measure();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

test("a delayed route and in-place turn bind one rest pose apiece for arbitrary seeks", () => {
  const measure = { hipHeight: 0.9, thigh: 0.4, shank: 0.4 };
  const phases = (seconds: number) => ({ seconds: 2 + seconds, spans: [2, seconds], events: [],
    instants: [{ name: "move", filmSecond: 2 }, { name: "hold", filmSecond: 2 + seconds }] });
  const walk = { type: "stepLocomote", props: { mode: "walk", start: "move", end: "hold",
    path: [{ x: 2.762, y: 1, z: 1.524 }] } } as const;
  const turn = { type: "travel", props: { target: { type: "root" }, arrivalFacing: { type: "yaw", yaw: 90 },
    start: "move", end: "hold" } } as const;
  let reads = 0;
  for (const [part, seconds] of [[walk, 10], [turn, 0.8]] as const) {
    const plan = prepareWindowTravel(part, phases(seconds), entry, measure);
    assert.ok(plan.success);
    const { clock } = plan.value;
    assert.equal(clock.seconds, (2 + seconds) - 2);
    assert.equal(clock.footfalls.at(-1)?.time, clock.seconds);
    assert.deepEqual(clock.exit.position, part === walk ? walk.props.path[0] : entry.position);
    const bound = prepareTravelTrack(clock, rig(() => ++reads));
    assert.ok(bound.success);
    for (let i = 128; i >= 0; --i) {
      const pose = bound.value.at(i * clock.seconds / 128);
      assert.equal(pose.root.position.x, bound.value.at(i * clock.seconds / 128).root.position.x);
    }
  }
  assert.equal(reads, 2);
  assert.equal(prepareWindowTravel(walk, phases(0.05), entry, measure).success, false);
  assert.equal(prepareWindowTravel(turn, phases(0), entry, measure).success, false);
  assert.equal(prepareWindowTravel({ ...walk, props: { ...walk.props, mode: "hop" } },
    phases(10), entry, measure).success, false);
});

test("seek order preserves measured planted ankles and the closing footfall", () => {
  let reads: number = 0;
  const result: ReturnType<typeof prepareTravelTrack> = prepareTravelTrack(plan(0.6, steps), rig(() => ++reads));
  assert.ok(result.success);
  const { at, footfalls } = result.value;
  const end: ITravelPose = at(1.5);
  assert.ok(vclose(end.root.position, { x: 2, y: 1, z: 0.6 }, rounding));
  assert.ok(end.velocity && vclose(end.velocity, { x: 0, y: 0, z: 0 }, rounding));
  assert.ok(end.limbs.leftLeg?.planted && end.limbs.rightLeg?.planted);
  assert.equal(end.limbs.rightArm, undefined);
  assert.equal(end.joints.length, 0);
  assert.equal(footfalls.length, 3);
  for (const foot of footfalls) {
    const pose: ITravelPose = at(foot.time);
    const goal: IAutoMovieHumanLimbGoal | undefined = pose.limbs[foot.side === "left" ? "leftLeg" : "rightLeg"];
    assert.ok(goal?.planted && goal.reach === "exact" && goal.contact);
    assert.ok(nclose(goal.point.y + goal.contact.y, 1, rounding));
    assert.ok(vclose(foot.velocity, { x: 0, y: 0, z: 0 }, rounding));
    assert.ok(vclose(foot.point, { x: goal.point.x, y: 1, z: goal.point.z }, rounding));
  }
  for (const t of [1.1, 0.5, 0.8, 0.6, 0.8]) {
    const pose: ITravelPose = at(t);
    assert.ok(pose.limbs.leftLeg?.planted);
    assert.ok(vclose(pose.limbs.leftLeg.point, { x: 2.1, y: 1.1, z: 0.3 }, rounding));
  }
  const middle: ITravelPose = at(0.8);
  assert.equal(middle.limbs.rightLeg?.planted, false);
  assert.equal(middle.limbs.rightLeg?.contact, undefined);
  assert.ok(vclose(middle.limbs.rightLeg!.point, { x: 1.89, y: 1.12, z: 0.3 }, rounding));
  assert.ok(vclose(at(0).limbs.rightLeg!.point, { x: 1.89, y: 1.08, z: 0 }, rounding));
  assert.equal(reads, 1);
});

test("open walk enclosures keep the interior pelvis drop and ankle lift across a cropped interval", () => {
  const body: IRig = { ...rig(() => {}), geometry: { joints: [], segments: [], collisionExclusions: [] } };
  const owner: Reader.ISubject = {
    id: "a", root: entry, motion: null, placement: null, frames: [], velocity: null, angularVelocity: null,
    bones: body.resolve!({ skeleton: "walker", joints: [], root: null }), clinical: null, polygon: null,
    limbs: [], travel: [], layers: [], bindings: [], surfaces: [], coverage: null,
  };
  const travel = plan(0.6, steps);
  const interval = { start: 0, end: travel.seconds };
  const tracks = prepareHumanTracks(owner, body, [{ travel, row: {
    performer: "a", action: "walk", program: "walk", role: null, overlay: null,
    occurrence: { root: "walk", path: [], iterations: [] }, entry: 0, interval, requested: undefined,
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], decisive: null, instants: [], events: [],
  }, parts: [{ type: "travel", props: { target: { type: "world", transform: travel.exit },
    start: "start", end: "end", arrivalFacing: "path", gait: {} } }] }]);
  assert.ok(tracks.success);
  const solids = [["hips", 2, 1.9], ["leftFoot", 2.1, 1.1]] as const;
  const root = prepareRootTracks(owner, solids.map(([partId, x, y]) => ({
    id: partId, entryId: "a", partId, material: null, anchored: false,
    geometry: { kind: "sphere", radius: 0.01 }, frame: { ...entry, position: { x, y, z: 0 } },
    bounds: { min: { x: x - 0.01, y: y - 0.01, z: -0.01 }, max: { x: x + 0.01, y: y + 0.01, z: 0.01 } },
  })), [], interval, [], body, tracks.value);
  for (const window of [interval, { start: 0.16, end: 1.35 }]) {
    const bound = boundHuman(root, body, undefined, window);
    assert.ok(bound && bound.maximumSpeed === null);
    for (const filmSecond of [1.3, 0.5, 0.3, 0.8]) {
      const sample = root.sample({ filmSecond });
      assert.equal(sample.errors?.length ?? 0, 0);
      for (const shape of sample.shapes) {
        const box = bound.pieces.find((piece) => piece.shape === shape.id)!.bounds;
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(box.min[axis] <= shape.bounds.min[axis] && box.max[axis] >= shape.bounds.max[axis]);
      }
    }
  }
});

test("a full-period swing changes support at the exact contact without losing the planted endpoint", () => {
  const clock: ITravelClock = plan(0.25, { ...steps, swing: 1, lead: "right" });
  const result: ReturnType<typeof prepareTravelTrack> = prepareTravelTrack(clock, rig(() => {}));
  assert.ok(result.success);
  const { at } = result.value;
  const time: number = clock.footfalls[0]!.time;
  assert.equal(at(time - Number.EPSILON / 4).limbs.rightLeg?.planted, false);
  const landing: ITravelPose = at(time);
  assert.ok(landing.limbs.leftLeg?.planted && landing.limbs.rightLeg?.planted);
  assert.equal(at(time + Number.EPSILON / 2).limbs.leftLeg?.planted, false);
  assert.ok(vclose(at(2).root.position, { x: 2, y: 1, z: 0.25 }, rounding));
});

test("the mid-foot root stays inside both reach spheres and reports its displayed rate", () => {
  const result: ReturnType<typeof prepareTravelTrack> = prepareTravelTrack(plan(0.6, steps), rig(() => {}));
  assert.ok(result.success);
  const { at } = result.value;
  for (const t of [0.2, 0.3, 0.5, 0.75, 0.9, 1, 1.3, 1.5]) {
    const { root, limbs } = at(t);
    for (const [leg, length] of [[limbs.leftLeg!, 0.8], [limbs.rightLeg!, 0.82]] as const)
      assert.ok(Math.hypot(root.position.y + 0.9 - leg.point.y, root.position.z - leg.point.z) <= length + rounding);
  }
  const pose: ITravelPose = at(0.3);
  assert.ok(pose.velocity && pose.root.position.y < 1);
  // A centred difference at the first swing apex has quadratic truncation
  // error. The 1e-6 s interval also amplifies metre rounding by 1e6.
  const before: ITravelPose = at(0.3 - 1e-6);
  const after: ITravelPose = at(0.3 + 1e-6);
  for (const axis of ["y", "z"] as const)
    assert.ok(nclose(pose.velocity[axis],
      (after.root.position[axis] - before.root.position[axis]) / 2e-6, 1e-9));
});

test("generated flat steps keep the unloaded ankle in range and transfer only after clearance", () => {
  const planned = prepareTravelClock({
    entry, measure: { hipHeight: 0.9, thigh: 0.4, shank: 0.4 },
    part: { type: "travel", props: {
      start: "start", end: "end", arrivalFacing: "path",
      target: { type: "world", transform: { ...entry, position: { ...entry.position, z: 4 } } },
    } },
  });
  assert.ok(planned.success && planned.value.delayedLift);
  let reads = 0;
  const result = prepareTravelTrack(planned.value, rig(() => ++reads));
  assert.ok(result.success);
  for (const { side, leave, time } of planned.value.footfalls) {
    const key = side === "left" ? "leftLeg" : "rightLeg";
    const from = result.value.at(leave).limbs[key]!.point;
    const to = result.value.at(time).limbs[key]!.point;
    for (let i = 1; i < 100; ++i) {
      const pose = result.value.at(leave + (time - leave) * i / 100);
      const point = pose.limbs[key]!.point;
      if (point.y - from.y <= FOOT_BEARING)
        assert.ok(point.z === from.z || point.z === to.z);
      const x = pose.root.position.z - point.z;
      const y = pose.root.position.y + 0.9 - point.y;
      const r = Math.hypot(x, y);
      const shank = side === "left" ? 0.4 : 0.42;
      const angle = Math.atan2(x, y) + Math.acos(Math.min(1, (r * r + shank * shank - 0.16) / (2 * r * shank)));
      assert.ok(angle <= 20 * Math.PI / 180, String(angle));
    }
  }
  assert.equal(reads, 1);
});

test("one measured rig binds a waypoint, two turns and opposed arm swing for arbitrary seeks", () => {
  const middle = { ...entry, position: { ...entry.position, z: 2 } };
  const end = { ...entry, position: { ...middle.position, x: 4 } };
  const plan = prepareTravelClock({
    entry, measure: { hipHeight: 0.9, thigh: 0.4, shank: 0.4 },
    part: { type: "travel", props: { start: "start", end: "end", arrivalFacing: "entry",
      armSwing: 0.8, via: [{ type: "world", transform: middle }],
      target: { type: "world", transform: end } } },
  });
  assert.ok(plan.success && plan.value.spans);
  let reads = 0;
  const track = prepareTravelTrack(plan.value, rig(() => ++reads));
  assert.ok(track.success);
  const { at, footfalls } = track.value;
  assert.deepEqual(at(plan.value.seconds).root, end);
  assert.deepEqual(at(plan.value.spans[0]!.seconds).root, middle);
  assert.deepEqual(at(footfalls[0]!.time).joints.map((j) => j.flexion), [12, -12]);
  for (const [i, step] of plan.value.footfalls.entries()) {
    const leg = step.side === "left" ? "leftLeg" : "rightLeg";
    const stance = step.side === "left" ? "rightLeg" : "leftLeg";
    const fixed = at(step.leave).limbs[stance]!.point;
    const foot = at(step.time).limbs[leg]!;
    assert.ok(foot.planted && foot.contact);
    assert.ok(vclose(V.add(foot.point, foot.contact), footfalls[i]!.point, rounding));
    for (let j = 32; j >= 0; --j) {
      const pose = at(step.leave + (step.time - step.leave) * j / 32);
      assert.ok(vclose(pose.limbs[stance]!.point, fixed, rounding));
    }
  }
  assert.equal(reads, 1);
});

test("fixed-facing walkers open toward the route and close each pair without crossing their feet", () => {
  for (const sign of [-1, 1]) {
    const destination = { ...entry.position, x: entry.position.x + sign * 1.25, z: -0.15 };
    const plan = prepareTravelClock({ entry, measure: { hipHeight: 0.9, thigh: 0.4, shank: 0.4 },
      part: { type: "travel", props: { start: "start", end: "end", facing: "entry",
        target: { type: "world", transform: { ...entry, position: destination } } } } });
    assert.ok(plan.success);
    let reads = 0;
    const track = prepareTravelTrack(plan.value, rig(() => ++reads));
    assert.ok(track.success);
    const { footfalls, seconds } = plan.value;
    assert.ok(footfalls.length >= 4);
    for (let i = 0; i < footfalls.length; i += 2) {
      assert.equal(footfalls[i]!.side, sign > 0 ? "left" : "right");
      assert.deepEqual(footfalls[i]!.point, footfalls[i + 1]!.point);
    }
    for (let i = 256; i >= 0; --i) {
      const pose: ITravelPose = track.value.at(seconds * i / 256);
      assert.deepEqual(pose.root.rotation, entry.rotation);
      assert.ok(pose.limbs.leftLeg!.point.x > pose.limbs.rightLeg!.point.x);
    }
    assert.ok(vclose(track.value.at(seconds).root.position, destination, rounding));
    assert.equal(reads, 1);
  }
});

test("each running stance gives way to projectile flight without stepping through earlier samples", () => {
  for (const [froude, duty] of [[0.6, 0.4], [1.3, 0.35], [5, 0.25]] as const) {
    const plan = prepareTravelClock({ entry, measure: { hipHeight: 0.9, thigh: 0.4, shank: 0.4 },
      part: { type: "travel", props: { start: "start", end: "end", pace: { froude, duty }, arrivalFacing: "path",
        target: { type: "world", transform: { ...entry, position: { ...entry.position, z: 4 } } } } } });
    assert.ok(plan.success);
    let reads = 0;
    const track = prepareTravelTrack(plan.value, rig(() => ++reads));
    assert.ok(track.success);
    const { footfalls, period, seconds } = plan.value;
    const { at } = track.value;
    assert.ok(vclose(at(seconds).root.position, plan.value.exit.position, rounding));
    for (let i = footfalls.length - 1; i > 0; --i) {
      const start = footfalls[i]!.leave, end = footfalls[i - 1]!.time;
      assert.ok(nclose(end - start, period * (1 - 2 * duty), rounding));
      const apex = at((start + end) / 2);
      assert.ok(!apex.limbs.leftLeg!.planted && !apex.limbs.rightLeg!.planted);
      assert.ok(nclose(apex.root.position.y - at(start).root.position.y,
        9.80665 * (end - start) * (end - start) / 8, rounding));
      assert.ok(nclose(apex.velocity!.z, plan.value.advance / period, rounding));
    }
    for (let j = 500; j >= 0; --j) {
      const pose = at(seconds * j / 500);
      for (const [leg, length] of [[pose.limbs.leftLeg!, 0.8], [pose.limbs.rightLeg!, 0.82]] as const)
        assert.ok(Math.hypot(pose.root.position.y + 0.9 - leg.point.y, pose.root.position.z - leg.point.z) <= length + rounding);
    }
    assert.equal(reads, 1);
  }
});

test("missing legs, excessive lift and a step beyond the legs' reach refuse before sampling", () => {
  const walker: IRig = rig(() => {});
  assert.ok(!prepareTravelTrack(plan(0.6, steps), { ...walker, resolve: () => [] }).success);
  assert.ok(!prepareTravelTrack(plan(0.6, { ...steps, lift: 1 }), walker).success);
  assert.ok(!prepareTravelTrack(plan(2, { ...steps, length: 2 }), walker).success);
});

test("a long-stride swing pitches the unloaded foot to keep dorsiflexion within the unloaded limit", () => {
  const clock: ITravelClock = plan(1.1, { ...steps, length: 0.55, lift: 0.08 });
  const result: ReturnType<typeof prepareTravelTrack> = prepareTravelTrack(clock, rig(() => {}));
  assert.ok(result.success);
  let pitched: boolean = false;
  for (const { side, leave, time } of clock.footfalls) {
    const key = side === "left" ? "leftLeg" : "rightLeg";
    assert.deepEqual(result.value.at(leave).limbs[key]!.rotation, entry.rotation);
    assert.deepEqual(result.value.at(time).limbs[key]!.rotation, entry.rotation);
    for (let i: number = 1; i < 64; ++i) {
      const pose: ITravelPose = result.value.at(leave + (time - leave) * i / 64);
      const goal: IAutoMovieHumanLimbGoal = pose.limbs[key]!;
      assert.equal(goal.planted, false);
      const forward = Q.rotateVector(goal.rotation!, { x: 0, y: 0, z: 1 });
      const toeDown = Math.asin(Math.max(-1, Math.min(1, -forward.y))) / Q.DEG2RAD;
      if (toeDown > 0) pitched = true;
      const dx = pose.root.position.z - goal.point.z;
      const dy = pose.root.position.y + 0.9 - goal.point.y;
      const r = Math.hypot(dx, dy);
      const shank = side === "left" ? 0.4 : 0.42;
      const shin = (Math.atan2(dx, dy) + Math.acos(Math.min(1, (r * r + shank * shank - 0.16) / (2 * r * shank)))) / Q.DEG2RAD;
      assert.ok(shin - toeDown <= 20 + 1e-5, `unloaded dorsiflexion ${shin - toeDown} deg exceeds 20 deg`);
    }
  }
  assert.ok(pitched, "expected long stride swing to pitch the unloaded foot");
});

test("turning in place pitches a lifted swing foot so unloaded dorsiflexion stays within 20 degrees", () => {
  const clock: ITravelClock = {
    entry,
    exit: { position: entry.position, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45) },
    seconds: 1, period: 0.5, advance: 0, lift: 0.06, turn: 45,
    footfalls: [
      { side: "left", point: entry.position, leave: 0.05, time: 0.45 },
      { side: "right", point: entry.position, leave: 0.55, time: 0.95 },
    ],
  };
  const result: ReturnType<typeof prepareTravelTrack> = prepareTravelTrack(clock, rig(() => {}));
  assert.ok(result.success);
  let pitched = false;
  for (const { side, leave, time } of clock.footfalls) {
    const key = side === "left" ? "leftLeg" : "rightLeg";
    const startGoal: IAutoMovieHumanLimbGoal = result.value.at(leave).limbs[key]!;
    const endGoal: IAutoMovieHumanLimbGoal = result.value.at(time).limbs[key]!;
    assert.equal(startGoal.planted, true);
    assert.equal(endGoal.planted, true);
    for (let i = 1; i < 64; ++i) {
      const pose: ITravelPose = result.value.at(leave + (time - leave) * i / 64);
      const goal: IAutoMovieHumanLimbGoal = pose.limbs[key]!;
      assert.equal(goal.planted, false);
      const forward = Q.rotateVector(goal.rotation!, { x: 0, y: 0, z: 1 });
      const toeDown = Math.asin(Math.max(-1, Math.min(1, -forward.y))) / Q.DEG2RAD;
      if (toeDown > 0) pitched = true;
      const hip = { x: pose.root.position.x, y: pose.root.position.y + 0.9, z: pose.root.position.z };
      const local = Q.rotateVector(Q.inverse(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        Math.atan2(forward.x, forward.z) / Q.DEG2RAD)), {
        x: goal.point.x - hip.x, y: goal.point.y - hip.y, z: goal.point.z - hip.z,
      });
      const r = Math.hypot(local.x, local.z, -local.y);
      const shank = side === "left" ? 0.4 : 0.42;
      const shin = (Math.acos(Math.min(1, (r * r + shank * shank - 0.16) / (2 * r * shank))) -
        Math.atan2(local.z, -local.y)) / Q.DEG2RAD;
      assert.ok(shin - toeDown <= 20 + 1e-5, `turn unloaded dorsiflexion ${shin - toeDown} deg exceeds 20 deg`);
    }
  }
  assert.ok(pitched, "expected turning lift to pitch the unloaded foot");
});

test("wide-stance standing entry and mild mat step-off jog preserve t=0 contacts and ballistic flight", () => {
  const matEntry: IAutoMovieRigidTransform = {
    position: { x: 1.4, y: 0.0127, z: 1.0 }, rotation: Q.identity(),
  };
  const planned = prepareTravelClock({
    entry: matEntry, measure: { hipHeight: 0.9, thigh: 0.4, shank: 0.4 },
    part: { type: "travel", props: {
      start: "start", end: "end", pace: { froude: 0.6, duty: 0.4 }, arrivalFacing: "path",
      target: { type: "world", transform: { position: { x: -0.3, y: 0, z: 2.2 }, rotation: Q.identity() } },
    } },
  });
  assert.ok(planned.success, JSON.stringify(planned));
  const wideAnkles = {
    left: { position: { x: 1.54, y: 0.0127 + 0.1, z: 1.0 }, rotation: Q.identity() },
    right: { position: { x: 1.25, y: 0.0127 + 0.08, z: 1.0 }, rotation: Q.identity() },
  };
  const enteredRoot = { position: { x: 1.4, y: 0.0115, z: 1.0 }, rotation: Q.identity() };
  const track = prepareTravelTrack(planned.value, rig(() => {}), {
    root: enteredRoot, ankles: wideAnkles, joints: [],
  });
  assert.ok(track.success, JSON.stringify(track));
  const at0 = track.value.at(0);
  assert.ok(vclose(at0.root.position, enteredRoot.position, 1e-12));
  assert.ok(vclose(at0.limbs.leftLeg!.point, wideAnkles.left.position, 1e-12));
  assert.ok(vclose(at0.limbs.rightLeg!.point, wideAnkles.right.position, 1e-12));
  const atEnd = track.value.at(planned.value.seconds);
  assert.ok(vclose(atEnd.root.position, { x: -0.3, y: 0, z: 2.2 }, 1e-12));
});

test("prepareWindowTravel fits faster-than-normal unpaced travel within fast walking speed and refuses unphysical speed", () => {
  const measure = { hipHeight: 0.9, thigh: 0.4, shank: 0.4 };
  const phases = (seconds: number) => ({
    seconds: seconds + 0.2, spans: [seconds, 0.2], events: [],
    instants: [{ name: "start", filmSecond: 0 }, { name: "arrive", filmSecond: seconds }, { name: "end", filmSecond: seconds + 0.2 }],
  });
  const carryRoute = { type: "travel" as const, props: {
    start: "start", end: "arrive", arrivalFacing: "path" as const,
    target: { type: "world" as const, transform: { position: { x: 2, y: 1, z: 1.5 }, rotation: Q.identity() } },
  } };
  for (const seconds of [2.5, 1.5, 1.3, 1.2]) {
    const bound = prepareWindowTravel(carryRoute, phases(seconds), entry, measure);
    assert.ok(bound.success, `expected ${seconds}s to succeed: ${JSON.stringify(bound)}`);
    assert.equal(bound.value.clock.seconds, seconds);
    assert.equal(bound.value.clock.footfalls.at(-1)?.time, seconds);
  }
  assert.equal(prepareWindowTravel(carryRoute, phases(0.4), entry, measure).success, false);
});

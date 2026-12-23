import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { carryArms } from "./carryArms";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ORIGIN: IAutoMovieRigidTransform = { position: ZERO, rotation: Q.identity() };
const RIG: IRig = {
  parents: new Map([["leftUpperArm", null], ["rightUpperArm", null]]), sites: new Map(),
  skeleton: { id: "walker", bones: (["leftUpperArm", "rightUpperArm"] as const).map((bone) => ({
    bone, parent: null, rest: Transform.identity(),
    constraint: { flexion: { min: -40, max: 100 }, abduction: { min: 0, max: 80 }, twist: { min: -60, max: 60 } } })) },
};

/** Three steps of a second each, whose feet leave the floor for half of it. */
function clock(arms: ITravelClock["arms"], elbows: number = 0): ITravelClock {
  return { entry: ORIGIN, exit: ORIGIN, seconds: 3, period: 1, lift: 0.04, advance: 0.5, elbows, arms,
    footfalls: ([["left", 1], ["right", 2], ["left", 3]] as const).map(([side, time]) => ({ side, time, leave: time - 0.5, point: ZERO })) };
}
let reads: number = 0;
/** A gait whose arms swing by ten degrees against each other. */
const SWING: ITravelTrack = { footfalls: [], at(): ITravelPose {
  ++reads;
  return { root: ORIGIN, velocity: null, angularVelocity: ZERO, limbs: {}, joints: [
    { bone: "leftUpperArm", flexion: 10, abduction: null, twist: null },
    { bone: "rightUpperArm", flexion: -10, abduction: null, twist: null },
    { bone: "leftLowerArm", flexion: 5, abduction: null, twist: null }] };
} };

test("the swing goes about the declared carriage, which comes and goes with the first and last step", () => {
  const result = carryArms(clock({ shoulder: 10, elbow: 0, swing: 0, flexion: 30, abduction: 25 }, 5), RIG, SWING);
  assert.ok(result.success);
  // Halfway through a smooth rise the carriage is half there.
  for (const [second, share] of [[0, 0], [0.5, 0.5], [1, 1], [2, 1], [2.5, 1], [2.75, 0.5], [3, 0]] as const) {
    const pose: ITravelPose = result.value.at(second);
    const [left, right] = (["leftUpperArm", "rightUpperArm"] as const).map((bone) => pose.joints.find((joint): boolean => joint.bone === bone)!);
    assert.deepEqual([left!.flexion, right!.flexion], [30 * share + 10, 30 * share - 10], "flexion at " + second);
    // The entered abduction gives way to the declared one by the same share.
    assert.deepEqual([left!.abduction, right!.abduction, pose.carried], [30, 30, share], "abduction at " + second);
    assert.equal(pose.joints.length, 3);
  }
});

test("a carriage of one axis leaves the other to the gait", () => {
  const forward = carryArms(clock({ shoulder: 10, elbow: 0, swing: 0, flexion: 30 }), RIG, SWING);
  assert.ok(forward.success);
  const pose: ITravelPose = forward.value.at(1.5);
  assert.equal(pose.carried, undefined);
  assert.ok(pose.joints.every(({ abduction }): boolean => abduction === null));
  const plain = carryArms(clock({ shoulder: 10, elbow: 0, swing: 0 }), RIG, SWING);
  assert.ok(plain.success);
  assert.equal(plain.value, SWING);
});

test("a carriage beyond the shoulder is refused before the gait is read", () => {
  const before: number = reads;
  for (const arms of [
    { shoulder: 10, elbow: 0, swing: 0, flexion: 95 },
    { shoulder: 20, elbow: 0, swing: 0, flexion: -30 },
    { shoulder: 0, elbow: 0, swing: 0, abduction: 81 },
  ]) assert.equal(carryArms(clock(arms), RIG, SWING).success, false);
  assert.equal(reads, before);
});

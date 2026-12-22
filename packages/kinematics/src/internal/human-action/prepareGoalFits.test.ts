import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig, Rigs } from "../performance/retainedRigs";
import { prepareGoalFits } from "./prepareGoalFits";

const owner: Reader.ISubject = {
  id: "a", root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  placement: null, motion: null, bones: null, polygon: null, clinical: null, frames: [],
  velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
  surfaces: [], bindings: [],
};

function skeleton(): Rigs {
  const bones: IAutoMovieBone[] = [];
  for (const side of ["right", "left"] as const) {
    const upper = `${side}UpperArm` as const, lower = `${side}LowerArm` as const;
    bones.push(
      { bone: upper, parent: null, rest: Transform.identity(), constraint: null },
      { bone: lower, parent: upper, rest: Transform.identity(), constraint: null },
      { bone: `${side}Hand`, parent: lower, rest: Transform.identity(), constraint: null },
    );
  }
  return new Map([["a", { skeleton: { id: "arms", bones }, sites: new Map(), parents: new Map(),
    resolve: () => assert.fail("No pose resolution is due before target admission.") }]]);
}

function goal(action: string, start: number, end: number, limb: IGoalTrack["limb"] = "rightArm"): IGoalTrack {
  return { performer: owner.id, action, start, end, limb,
    at: () => motionFailure("motion.target", "reference", action, "a frame", "Unavailable frame.") };
}

test("shared boundaries preserve instantaneous targets and deterministic cross-limb error order", () => {
  const result = prepareGoalFits([
    goal("out", 2, 4), goal("tap", 2, 2), goal("across", 1, 3, "leftArm"), goal("in", 0, 2),
    goal("final", 4, 4),
  ], skeleton(), 4);
  assert.ok(result.success);
  const apply = result.value.get("a")!;
  function findings(filmSecond: number, side?: Reader.IInstant["side"]) {
    const read = apply({ filmSecond, side }, owner);
    assert.ok(!read.success);
    assert.equal(read.value, owner);
    assert.ok(read.errors.every((error) => error.location?.filmTime === filmSecond));
    return read.errors.map((error) => error.value);
  }
  assert.deepEqual(findings(2, "left"), ["in", "across", "tap"]);
  assert.deepEqual(findings(2), ["across", "tap", "out"]);
  assert.deepEqual(findings(4), ["out", "final"]);
  assert.deepEqual(findings(4, "right"), ["final"]);
  assert.deepEqual(findings(0), ["in"]);
  assert.ok(apply({ filmSecond: 0, side: "left" }, owner).success);
  assert.deepEqual(findings(2, "left"), ["in", "across", "tap"]);
});

test("overlaps, duplicate instants, missing chains and invalid bounds fail before playback", () => {
  const rigs = skeleton();
  for (const goals of [[goal("a", 1, 2), goal("b", 1.5, 3)], [goal("a", 1, 1), goal("b", 1, 1)]]) {
    const result = prepareGoalFits(goals, rigs, 4);
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.kind, "conflict");
  }
  for (const invalid of [goal("reverse", 2, 1), goal("bad", 0, NaN)]) {
    const result = prepareGoalFits([invalid], rigs, 4);
    assert.ok(!result.success);
    assert.equal(result.errors[0]?.kind, "timing");
  }
  const missing = prepareGoalFits([goal("step", 0, 3, "leftLeg")], rigs, 4);
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]?.kind, "reference");
});

test("arbitrary seeks inspect logarithmically many bounds and evaluate only the active target", () => {
  let bounds = 0;
  const visits: number[] = [];
  const rows = Array.from({ length: 1024 }, (_, index): IGoalTrack => ({
    ...goal(String(index), index, index + 0.5),
    get start() { bounds++; return index; },
    get end() { bounds++; return index + 0.5; },
    at() { visits.push(index); return { success: true, value: null }; },
  }));
  const result = prepareGoalFits(rows, skeleton(), 1024);
  assert.ok(result.success);
  const apply = result.value.get("a")!;
  for (const filmSecond of [1023.25, 0.25, 750.75, 501.25, 1023.25]) {
    bounds = 0;
    assert.ok(apply({ filmSecond }, owner).success);
    // At most 11 comparisons for 1024 ends, then the candidate and its successor.
    assert.ok(bounds <= 11 + 2 * 2);
  }
  assert.deepEqual(visits, [1023, 0, 501, 1023]);
});

test("a limb is loose on the way to and from its hold, and its checks read the final pose", () => {
  const rest = (x: number, y: number) =>
    ({ translation: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
  const body = { id: "arm", bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(-0.2, 1.4), constraint: null },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(-0.3, 0), constraint: null },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(-0.28, 0), constraint: null },
  ] satisfies IAutoMovieBone[] };
  const pose = K.prepareResolvePose(body, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const resolve = (value: IAutoMoviePose) => K.indexResolvedBones(pose(value));
  const rig: IRig = { human: true, skeleton: body, sites: new Map(), resolve,
    parents: new Map([["rightUpperArm", null], ["rightLowerArm", "rightUpperArm"], ["rightHand", "rightLowerArm"]]) };
  const actor: Reader.ISubject = { ...owner, bones: resolve({ skeleton: body.id, root: null, joints: [] }) };
  const checked: Reader.ISubject[] = [];
  const result = prepareGoalFits([{
    performer: "a", action: "reach", limb: "rightArm", start: 0, end: 4,
    freeArm: { arrival: 1, release: 3, base: () => actor },
    checkFit(_, subject) {
      checked.push(subject);
      return motionFailure("motion.meeting", "gap", "a", "a gap", "A gap is missed.").errors;
    },
    at: () => ({ success: true, value: { point: { x: -0.3, y: 1.2, z: 0.3 }, bend: { x: -0.4, y: 1.1, z: -0.2 },
      reach: "exact" } }),
  }], new Map([["a", rig]]), 4);
  assert.ok(result.success);
  const apply = result.value.get("a")!;
  assert.deepEqual([...apply.times!].sort((a, b) => a - b), [0, 1, 3, 4]);
  assert.deepEqual([0.5, 1, 2, 3, 3.5].map((filmSecond) => apply.loose!("rightArm", { filmSecond })),
    [true, false, false, false, true]);
  assert.equal(apply.loose!("leftArm", { filmSecond: 0.5 }), false);
  assert.ok(apply({ filmSecond: 2 }, actor).success);
  assert.equal(checked.length, 0);
  assert.equal(apply.check!({ filmSecond: 2 }, actor).length, 1);
  assert.deepEqual(checked, [actor]);
});

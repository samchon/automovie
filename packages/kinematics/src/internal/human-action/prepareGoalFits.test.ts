import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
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
import { prepareLimbFit } from "./prepareLimbFit";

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

test("G6 prepared limb spans perform zero prepareLimbFit and zero checkFit calls during arbitrary playback seeks", () => {
  const bones: IAutoMovieBone[] = [
    { bone: "rightUpperArm", parent: null, rest: { translation: { x: -0.2, y: 1.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: { translation: { x: -0.3, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
    { bone: "rightHand", parent: "rightLowerArm", rest: { translation: { x: -0.28, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }, constraint: null },
  ];
  const skeletonDef = { id: "g6-arm", bones };
  const resolvePose = K.prepareResolvePose(skeletonDef, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const resolve = (pose: IAutoMoviePose) => K.indexResolvedBones(resolvePose(pose));
  const restBones = resolve({ skeleton: skeletonDef.id, root: null, joints: [] });
  const rig: IRig = {
    human: true,
    skeleton: skeletonDef,
    sites: new Map(),
    parents: new Map([["rightUpperArm", null], ["rightLowerArm", "rightUpperArm"], ["rightHand", "rightLowerArm"]]),
    resolve,
  };
  const posedOwner: Reader.ISubject = { ...owner, bones: restBones };

  let fitCalls = 0;
  let checkFitCalls = 0;
  const countingBind: typeof prepareLimbFit = (r, limb) => {
    const inner = prepareLimbFit(r, limb);
    if (!inner) return null;
    return Object.assign((...args: Parameters<typeof inner>) => {
      ++fitCalls;
      return inner(...args);
    }, { swivels: inner.swivels });
  };

  const track: IGoalTrack = {
    performer: "a",
    action: "reach",
    limb: "rightArm",
    start: 0,
    end: 2,
    base: () => posedOwner,
    decisive: [0, 1, 2],
    checkFit: () => {
      ++checkFitCalls;
      return undefined;
    },
    at(instant) {
      const u = instant.filmSecond / 2;
      return {
        success: true,
        value: {
          point: { x: -0.2, y: 1.1 + 0.12 * u, z: 0.25 + 0.08 * u },
          bend: { x: -0.2, y: 1.05, z: -0.15 },
          reach: "exact",
        },
      };
    },
  };

  const prepared = prepareGoalFits([track], new Map([["a", rig]]), 2, countingBind);
  assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared.errors));
  assert.ok(fitCalls > 0, "Preparation must solve decisive keys.");
  assert.ok(checkFitCalls > 0, "Preparation must certify checkFit.");

  // Reset counters before playback reads.
  fitCalls = 0;
  checkFitCalls = 0;
  const apply = prepared.value.get("a")!;
  const coldMid = apply({ filmSecond: 1 }, posedOwner);
  assert.ok(coldMid.success);

  // Seek backward, repeated, shuffled, interleaved, and across seams.
  for (const instant of [
    { filmSecond: 2, side: "left" as const },
    { filmSecond: 0 },
    { filmSecond: 1.5 },
    { filmSecond: 0.25 },
    { filmSecond: 1 },
    { filmSecond: 1.75 },
    { filmSecond: 0.5 },
  ]) {
    const sample = apply(instant, posedOwner);
    assert.ok(sample.success);
    assert.equal(sample.value.limbs.length, 1);
  }
  const warmMid = apply({ filmSecond: 1 }, posedOwner);
  assert.ok(warmMid.success);
  assert.deepEqual(warmMid.value.motion?.pose, coldMid.value.motion?.pose);
  assert.equal(fitCalls, 0, "ApplyGoals must perform zero prepareLimbFit calls at read time.");
  assert.equal(checkFitCalls, 0, "ApplyGoals must perform zero checkFit calls at read time.");

  // Verify ACL object-space endpoint accuracy <= FILM_REFINEMENT across interior seeks.
  for (const t of [0.25, 0.5, 0.75, 1.25, 1.5, 1.75]) {
    const sample = apply({ filmSecond: t }, posedOwner);
    assert.ok(sample.success);
    const hand = sample.value.bones?.[Index.rightHand];
    assert.ok(hand);
    const actual = Rigid.preparePoint(posedOwner.root)(hand.worldPosition);
    const expected = track.at({ filmSecond: t }, posedOwner);
    assert.ok(expected.success && expected.value);
    assert.ok(V.distance(actual, expected.value.point) <= Film.FILM_REFINEMENT);
  }
});

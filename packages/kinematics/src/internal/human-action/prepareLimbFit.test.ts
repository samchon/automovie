import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareTravelClock } from "../human-travel/prepareTravelClock";
import { plantPeaks } from "../audit/plantPeaks";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import { boundHuman } from "../performance/boundHuman";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { prepareArmPath } from "./prepareArmPath";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { prepareGoalFits } from "./prepareGoalFits";
import { prepareGripGoals } from "./prepareGripGoals";
import { prepareHumanTracks } from "./prepareHumanTracks";
import { prepareLimbFit } from "./prepareLimbFit";
import { prepareLimbBinder } from "./prepareLimbBinder";
import { prepareUseHandle } from "../human-custody/prepareUseHandle";

const frame = { position: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const rest: IAutoMoviePose = { skeleton: "walker", root: null, joints: [] };

function rig(locked = false): IRig {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone, parent, rest: { ...Transform.identity(), translation: { x, y, z: 0 } },
      constraint: locked && bone === "rightUpperLeg" ? { flexion: null, abduction: null, twist: null } : null };
  }
  const skeleton: IAutoMovieSkeleton = { id: rest.skeleton, bones: [
    bone("hips", null, 0, 0.9),
    bone("rightUpperArm", "hips", 0, 0), bone("rightLowerArm", "rightUpperArm", -0.3, 0),
    bone("rightHand", "rightLowerArm", -0.3, 0),
    bone("rightUpperLeg", "hips", -0.1, 0), bone("rightLowerLeg", "rightUpperLeg", 0, -0.4),
    bone("rightFoot", "rightLowerLeg", 0, -0.4),
    bone("leftUpperLeg", "hips", 0.1, 0), bone("leftLowerLeg", "leftUpperLeg", 0, -0.4),
    bone("leftFoot", "leftLowerLeg", 0, -0.4),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return { skeleton, sites: new Map(), parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)) };
}

test("a held tool unwinds through neutral controls with one FK per random seek", () => {
  const resolve = rig().resolve!;
  const key = (twist: number): IAutoMoviePose => ({ ...rest, joints: [
    { bone: "rightUpperArm", flexion: 0, abduction: 0, twist },
  ] });
  let calls = 0;
  const path = prepareArmPath("right", { resolve: (pose) => {
    ++calls;
    return resolve(pose);
  } }, 0, 1, key(-40), key(-72), undefined, true);
  assert.equal(calls, 0);
  const midpoint = AutoMovieHumanoidRestFrame.rightUpperArm?.twist?.neutral ?? 0;
  for (const [t, expected] of [[1, -72], [0.5, 0.75 * midpoint - 14], [0, -40], [1, -72]] as const)
    assert.equal(path(t, rest, frame).pose.joints[0]!.twist, expected);
  assert.equal(calls, 4);
  assert.ok(path.rates.get("rightUpperArm")! >= 72 * Math.PI / 180);
});

test("pickup and refits bind each rig and limb only once inside their reader", () => {
  const base = rig();
  let accesses = 0;
  const body = { ...base, get skeleton() { ++accesses; return base.skeleton; } };
  const bind = prepareLimbBinder();
  const first = bind(body, "rightArm");
  assert.ok(first && accesses > 0);
  const count = accesses;
  for (let i = 0; i < 100; ++i) assert.equal(bind(body, "rightArm"), first);
  assert.equal(accesses, count);
  assert.notEqual(bind(body, "rightLeg"), first);
  assert.notEqual(bind(base, "rightArm"), first);
  assert.notEqual(prepareLimbBinder()(body, "rightArm"), first);
});

test("a use fitted at closure retains its tangent and removes the second pickup solve", () => {
  const body = rig();
  const bones = body.resolve!(rest);
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation: frame.rotation };
  const grip = { ...origin, position: { x: -0.07, y: 0, z: 0 } };
  const tip = { ...origin, position: { x: 0.1, y: 0, z: 0 } };
  const target = Rigid.prepareCompose(frame)(Rigid.prepareCompose(Rigid.bone(bones[Index.rightHand]!))(grip));
  const attachment = { position: { x: 0, y: 0.01, z: 0 },
    rotation: { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 } };
  const entry = Rigid.prepareParent(attachment)(target);
  const use = { tip: "tip", line: "square" } as const;
  let resolutions = 0;
  const actor: IRig = { ...body, sites: new Map([["gripRight", { bone: "rightHand", frame: grip }]]),
    resolve(pose) { ++resolutions; return body.resolve!(pose); } };
  const select = (placement: typeof frame, working: typeof frame | undefined) =>
    prepareUseHandle(actor, subject, "right", "take", placement, origin, grip, working, use, "half", 0.02);
  assert.ok(!select(entry, undefined).success && !select(entry, origin).success);
  assert.ok(!select({ ...entry, position: { ...entry.position, y: 10 } }, tip).success);
  assert.equal(resolutions, 0);
  const result = select(entry, tip);
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(result.value.handle, attachment);
  const before = resolutions;
  const goals = prepareGripGoals([{ performer: "a", action: "take", side: "right", start: 0, end: 1,
    pickup: { opening: subject, closure: subject, fitted: result.value.pose },
    at() { return assert.fail("the admitted closure must not be fitted again"); },
  }], new Map([["a", { ...actor, human: true }]]));
  assert.ok(goals.success && goals.value[0]!.pickup);
  assert.equal(resolutions, before);

  // An axial tool held at full reach cannot take a transverse grip.
  // The wrist must already coincide with the entered wrist at closure.
  const axial = { position: attachment.position, rotation: { x: 1, y: 0, z: 0, w: 0 } };
  const bench = Rigid.prepareParent(axial)(target);
  const driver = prepareUseHandle(actor, subject, "right", "take", bench, origin, grip, tip,
    { tip: "tip", line: "forearm" }, "round", 0.02);
  assert.ok(driver.success, JSON.stringify(driver));
  assert.deepEqual(driver.value.handle, axial);
});

test("a lifted sphere uses one FK per free transfer seek and retains the rigid lift and tail", () => {
  const body = rig();
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones: body.resolve!(rest), frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const closure: IAutoMoviePose = { ...rest, joints: [
    { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 35 },
  ] };
  let resolutions = 0;
  const actor: IRig = { ...body, human: true, sites: new Map([["gripRight", { bone: "rightHand", frame }]]),
    resolve(pose) { ++resolutions; return body.resolve!(pose); } };
  const rigs = new Map([["a", actor]]);
  const goals = prepareGripGoals([{ performer: "a", side: "right", action: "take", start: 0, end: 3,
    carry: { start: 1, end: 2, opening: rest, closure }, transport: { prop: "sphere", stop: 2 },
    at() { assert.fail("the rigid path must not be sampled during free transport"); },
  }], rigs);
  assert.ok(goals.success);
  assert.deepEqual(goals.value.map((g) => [g.start, g.end, !!g.pickup]),
    [[0, 1, false], [1, 2, true], [2, 3, false]]);
  const fits = prepareGoalFits(goals.value, rigs, 3);
  assert.ok(fits.success);
  const before = resolutions;
  for (const filmSecond of [1.5, 1.25, 1.75, 1.5]) {
    const result = fits.value.get("a")!({ filmSecond }, subject);
    assert.ok(result.success);
    assert.equal(result.value.limbs[0]!.limits.length, 0);
    assert.ok(result.value.limbs[0]!.contacts[0]!.errorMetres < 1e-12);
  }
  assert.equal(resolutions - before, 4);
  // Both the carry closure left limit (t = 2, side: "left") and the post-carry
  // hold at t = 2 must preserve the solved carrying elbow instead of reverting
  // to the entered hanging arm pole.
  const abducted: IAutoMoviePose = { ...rest, joints: [
    { bone: "rightUpperArm", flexion: 0, abduction: 30, twist: 0 },
    { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 0 },
  ] };
  const abductedBones = body.resolve!(abducted);
  const abductedHand = Rigid.bone(abductedBones[Index.rightHand]!);
  const abductedElbow = abductedBones[Index.rightLowerArm]!.worldPosition;
  const holdGoals = prepareGripGoals([{ performer: "a", side: "right", action: "take", start: 0, end: 3,
    carry: { start: 1, end: 2, opening: rest, closure: abducted }, transport: { prop: "sphere", stop: 2 },
    at: () => abductedHand,
  }], new Map([["a", { ...body, human: true, sites: new Map([["gripRight", { bone: "rightHand", frame }]]) }]]));
  assert.ok(holdGoals.success);
  const postTarget = holdGoals.value[2]!.at({ filmSecond: 2 }, subject);
  assert.ok(postTarget.success && postTarget.value);
  assert.ok(V.distance(postTarget.value.bend, Rigid.preparePoint(subject.root)(abductedElbow)) < 1e-12);
});

test("a free pickup samples one FK per interior pose and retains the exact closure goal", () => {
  const body = rig();
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones: body.resolve!(rest), frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const hand = body.resolve!({ ...rest, joints: [
    { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 35 },
  ] })[Index.rightHand]!;
  const grip = { position: { x: -0.07, y: 0, z: 0 }, rotation: frame.rotation };
  const target = Rigid.prepareCompose(frame)(Rigid.prepareCompose({
    position: hand.worldPosition, rotation: hand.worldRotation,
  })(grip));
  let resolutions = 0, reads = 0;
  const actor: IRig = { ...body, human: true, sites: new Map([["gripRight", { bone: "rightHand", frame: grip }]]),
    resolve(pose) { ++resolutions; return body.resolve!(pose); } };
  const rigs = new Map([["a", actor]]);
  const goals = prepareGripGoals([{ performer: "a", action: "take", side: "right", start: 0, end: 1,
    pickup: { opening: subject, closure: subject }, at(instant) {
      ++reads;
      assert.equal(instant.filmSecond, 1);
      return target;
    } }], rigs);
  assert.ok(goals.success && goals.value[0]!.pickup);
  const fits = prepareGoalFits(goals.value, rigs, 1);
  assert.ok(fits.success);
  const apply = fits.value.get("a")!;
  const before = resolutions;
  for (const filmSecond of [0.5, 0.1, 0.9, 0.5]) {
    const result = apply({ filmSecond }, subject);
    assert.ok(result.success, JSON.stringify(result.value?.limbs));
    assert.equal(result.value.limbs[0]!.limits.length, 0);
    if (filmSecond === 0.5) {
      const elbow = result.value.motion!.pose.joints.find((joint) => joint.bone === "rightLowerArm")!;
      assert.ok(Math.abs(elbow.flexion! - 45) < 1e-8);
    }
  }
  assert.equal(resolutions - before, 4);
  assert.equal(reads, 1);
  const close = apply({ filmSecond: 1 }, subject);
  assert.ok(close.success);
  assert.equal(reads, 2);
  assert.ok(close.value.limbs[0]!.contacts[0]!.errorMetres < 1e-12);
});

test("free reach and return fit only their contact boundaries and retain the live hold", () => {
  const body = rig();
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones: body.resolve!(rest), frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const bones = body.resolve!({ ...rest, joints: [
    { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 35 },
  ] });
  const wrist = Rigid.prepareCompose(frame)(Rigid.bone(bones[Index.rightHand]!));
  const bend = Rigid.preparePoint(frame)(bones[Index.rightLowerArm]!.worldPosition);
  let resolutions = 0, reads = 0;
  const actor: IRig = { ...body, human: true, resolve(pose) { ++resolutions; return body.resolve!(pose); } };
  const fits = prepareGoalFits([{
    performer: "a", action: "reach", limb: "rightArm", start: 0, end: 3,
    freeArm: { arrival: 1, release: 2, base: () => subject },
    at(instant) {
      ++reads;
      assert.ok(instant.filmSecond >= 1 && instant.filmSecond <= 2);
      return { success: true, value: { point: wrist.position, rotation: wrist.rotation, bend, reach: "exact" } };
    },
  }], new Map([["a", actor]]), 3);
  assert.ok(fits.success);
  const apply = fits.value.get("a")!;
  const before = resolutions;
  for (const filmSecond of [0.0001, 2.9999, 2.5, 0.5]) {
    const result = apply({ filmSecond }, subject);
    assert.ok(result.success);
    const arm = result.value.motion!.pose.joints.find((joint) => joint.bone === "rightLowerArm")!;
    assert.ok(Math.abs(arm.flexion! - (filmSecond % 1 === 0.5 ? 45 : 0)) < 1e-8);
  }
  assert.equal(resolutions - before, 4);
  assert.equal(reads, 2);
  for (const filmSecond of [1, 1.5, 2]) assert.ok(apply({ filmSecond }, subject).success);
  assert.equal(reads, 5);
  assert.equal(apply.spans, undefined);

  const repeated = prepareGoalFits([0, 3].map((start): IGoalTrack => ({
    performer: "a", action: "reach", limb: "rightArm", start, end: start + 3,
    freeArm: { arrival: start + 1, release: start + 2, base: () => subject, fixed: true },
    at: () => ({ success: true, value: { point: wrist.position, rotation: wrist.rotation, bend, reach: "exact" } }),
  })), new Map([["a", actor]]), 6);
  assert.ok(repeated.success);
  assert.deepEqual(repeated.value.get("a")!.spans?.map((span) => [span.start, span.end]),
    [[0, 1], [2, 3], [3, 4], [5, 6]]);

  const spatial: number[] = [];
  const paired = prepareGoalFits([{
    performer: "a", action: "clasp", limb: "rightArm", start: 0, end: 3,
    freeArm: { arrival: 1, release: 2, clasp: true, base: () => subject },
    at({ filmSecond }) {
      spatial.push(filmSecond);
      return { success: true, value: { point: wrist.position, rotation: wrist.rotation, bend, reach: "exact" } };
    },
  }], new Map([["a", actor]]), 3);
  assert.ok(paired.success);
  const clasp = paired.value.get("a")!;
  const count = resolutions;
  for (const filmSecond of [2.75, 0.25, 0, 3, 0.25]) assert.ok(clasp({ filmSecond }, subject).success);
  assert.equal(resolutions - count, 5);
  assert.deepEqual(spatial, [0.5, 2.5]);
  for (const filmSecond of [0.75, 1.5, 2.25]) assert.ok(clasp({ filmSecond }, subject).success);
  assert.deepEqual(spatial, [0.5, 2.5, 0.75, 1.5, 2.25]);
});

test("a fixed hand offer bounds the reach and return and leaves a stationary hold", () => {
  const body: IRig = { ...rig(), human: true, geometry: { joints: [], segments: [] } };
  const bones = body.resolve!(rest);
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const world = Rigid.prepareCompose(frame);
  const raised = body.resolve!({ ...rest, joints: [
    { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 0 },
  ] });
  const wrist = world(Rigid.bone(raised[Index.rightHand]!));
  const bend = world(Rigid.bone(raised[Index.rightLowerArm]!)).position;
  const interval = { start: 0, end: 3 };
  const fits = prepareGoalFits([{
    ...interval, performer: "a", action: "offer", limb: "rightArm",
    freeArm: { arrival: 1, release: 2, base: () => subject, fixed: true },
    at: () => ({ success: true, value: { point: wrist.position, rotation: wrist.rotation, bend, reach: "exact" } }),
  }], new Map([["a", body]]), 3);
  assert.ok(fits.success);
  const apply = fits.value.get("a")!;
  const plan = prepareRootTracks(subject, [{
    id: "palm", partId: "rightHand", entryId: "a", anchored: false, material: null,
    geometry: { kind: "sphere", radius: 0.05 }, frame: world(Rigid.bone(bones[Index.rightHand]!)),
    bounds: { min: frame.position, max: frame.position },
  }], [], interval, [], body);
  assert.equal(boundHuman(plan, body, (instant, owner) => apply(instant, owner), interval), null);
  const bound = boundHuman(plan, body, apply, interval);
  assert.ok(bound);
  assert.deepEqual(bound.boundaries.map((b) => b.filmSecond), [0, 1, 2, 3]);
  assert.equal(bound.pieces[1]!.maximumSpeed, 0);
  for (const [i, piece] of bound.pieces.entries()) {
    let previous = plan.sample({ filmSecond: i }, undefined, apply).shapes[0]!.frame.position;
    for (let j = 1; j <= 32; ++j) {
      const point = plan.sample({ filmSecond: i + j / 32 }, undefined, apply).shapes[0]!.frame.position;
      assert.ok(32 * Math.hypot(point.x - previous.x, point.y - previous.y, point.z - previous.z) <= piece.maximumSpeed!);
      previous = point;
    }
  }
});

test("a straight supporting leg preserves the foot attitude despite a lateral knee pole", () => {
  const base: IRig = rig();
  const bones = base.resolve!(rest);
  let resolutions: number = 0;
  const body: IRig = { ...base, human: true, resolve(pose) {
    ++resolutions;
    return base.resolve!(pose);
  } };
  const world = Rigid.preparePoint(frame);
  const solve = prepareLimbFit(body, "rightLeg")!;
  const foot = bones[Index.rightFoot]!;
  const result = solve(frame, rest, bones, {
    point: world(foot.worldPosition), rotation: foot.worldRotation, reach: "exact",
    bend: world({ ...foot.worldPosition, x: -1 }),
  }, "side-step");
  assert.ok(result.success, JSON.stringify(result.value?.observation));
  assert.equal(resolutions, 0);
  assert.equal(result.value.bones, bones);
  assert.ok(result.value.observation.positionErrorMetres < 1e-12);
  assert.ok(result.value.observation.orientationErrorDegrees! <= 0.01);
  assert.deepEqual(result.value.observation.limits, []);
});

test("a reachable grip swivels away from a pole that would overbend the wrist", () => {
  const body: IRig = { ...rig(), human: true };
  const target = body.resolve!({ ...rest, joints: [
    { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 35 },
  ] });
  const hand = target[Index.rightHand]!;
  const world = Rigid.preparePoint(frame);
  const solve = prepareLimbFit(body, "rightArm")!;
  const result = solve(frame, rest, body.resolve!(rest), {
    point: world(hand.worldPosition), rotation: hand.worldRotation, reach: "exact",
    bend: world({ ...hand.worldPosition, x: 0 }),
  }, "grasp");
  assert.ok(result.success, JSON.stringify(result.value?.observation));
  assert.ok(result.value.observation.positionErrorMetres < 1e-12);
  assert.ok(result.value.observation.orientationErrorDegrees! <= 0.01);
  assert.deepEqual(result.value.observation.limits, []);
  const goal = { point: world(hand.worldPosition), rotation: hand.worldRotation, reach: "exact" as const,
    bend: world({ ...hand.worldPosition, x: 0 }) };
  const cold = prepareLimbFit(body, "rightArm")!(frame, rest, body.resolve!(rest), goal, "grasp");
  result.value.pose.joints[0]!.flexion = -1;
  assert.deepEqual(solve(frame, rest, body.resolve!(rest), goal, "grasp"), cold);
  // Sharing the swivel does not discharge a new material obligation.
  const invalid = solve(frame, rest, body.resolve!(rest), { ...goal,
    limits: [{ contact: frame.position, bound: -1 }] }, "grasp");
  assert.ok(!invalid.success);
  assert.deepEqual(solve(frame, rest, body.resolve!(rest), goal, "grasp"), cold);
});

test("an exact straight entry reuses displayed bones and checks contact without inventing a bend plane", () => {
  const body = rig();
  const bones = body.resolve!(rest);
  let resolutions = 0;
  const solve = prepareLimbFit({ ...body, resolve(pose) {
    resolutions++;
    return body.resolve!(pose);
  } }, "rightLeg")!;
  const world = Rigid.preparePoint(frame);
  const point = world(bones[Index.rightFoot]!.worldPosition);
  const bend = world(bones[Index.rightLowerLeg]!.worldPosition);
  const goal = { point, bend, rotation: { ...frame.rotation, w: -1 }, reach: "exact" as const,
    limits: [{ contact: { x: 0, y: 0, z: 0.1 }, bound: 0 }] };
  const result = solve(frame, rest, bones, goal, "enter");
  assert.ok(result.success);
  assert.equal(result.value.pose, rest);
  assert.equal(result.value.bones, bones);
  assert.equal(result.value.observation.contacts[0]!.errorMetres, 0);
  assert.equal(resolutions, 0);
  assert.equal(solve(frame, rest, bones, goal, "release", true).success, false);
  assert.equal(solve(frame, rest, bones, { ...goal, limits: [{ contact: point, bound: -1 }] }, "enter").success, false);
  const moved = solve(frame, rest, bones, { point: { ...point, z: 0.1, y: 0.25 }, bend }, "move");
  assert.ok(moved.success);
  assert.equal(resolutions, 1);
});

test("an unchanged fitted chain still reports the actual out-of-range entered joint", () => {
  const body = rig(true);
  const pose = { ...rest, joints: [{ bone: "rightUpperLeg" as const, flexion: 10, abduction: 0, twist: 0 }] };
  const bones = body.resolve!(pose);
  const world = Rigid.preparePoint(frame);
  const result = prepareLimbFit(body, "rightLeg")!(frame, pose, bones, {
    point: world(bones[Index.rightFoot]!.worldPosition),
    bend: world(bones[Index.rightLowerLeg]!.worldPosition),
  }, "keep");
  assert.ok(!result.success && result.value);
  assert.equal(result.value.bones, bones);
  assert.equal(result.value.observation.limits[0]?.excessDegrees, 10);
  assert.equal(result.errors[0]?.kind, "range");
});

test("forward endpoint error is independent of the clinical range verdict", () => {
  const body = rig();
  const solve = prepareLimbFit(body, "rightLeg");
  assert.ok(solve);
  const target = { point: { x: 1.9, y: -0.2, z: 0 }, bend: { x: 1.9, y: 0.9, z: 1 } };
  const bones = body.resolve!(rest);
  const result = solve(frame, rest, bones, target, "reach");
  assert.ok(result.success);
  assert.ok(Math.abs(result.value.observation.positionErrorMetres - 0.3) <= 1e-14);
  const exact = solve(frame, rest, bones, { ...target, reach: "exact" }, "reach");
  assert.ok(!exact.success);
  assert.equal(exact.errors[0]?.kind, "reach");
  const contact = { x: 0, y: -0.1, z: 0 };
  const measured = solve(frame, rest, bones, { ...target, contact }, "reach");
  assert.ok(measured.success);
  assert.equal(measured.value.observation.contacts[0]!.boundMetres, null);
  const limited = solve(frame, rest, bones, { ...target, contact,
    limits: [{ contact, bound: 0.4 }, { contact: { ...contact }, bound: 0.15 }] }, "reach");
  assert.ok(!limited.success && limited.value);
  assert.equal(limited.value.observation.contacts.length, 1);
  assert.equal(limited.value.observation.contacts[0]!.boundMetres, 0.15);
  const locked = rig(true);
  const failure = prepareLimbFit(locked, "rightLeg")!(frame, rest, locked.resolve!(rest),
    { ...target, point: { ...target.point, y: 0.3, z: 0.15 }, reach: "exact" }, "reach");
  assert.ok(!failure.success && failure.value);
  assert.ok(failure.errors.some((error) => error.kind === "range"));
  assert.ok(failure.value.observation.positionErrorMetres < 1e-12);
  assert.ok(failure.value.observation.limits.length);
});

test("the 0.4 second standing prefix keeps touchdown instants on the native step clock", () => {
  const body = { ...rig(), human: true };
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones: body.resolve!(rest), frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const part: Extract<IHumanAction.Part, { type: "travel" }> = {
    type: "travel", props: { start: "start", end: "end", arrivalFacing: "path",
      target: { type: "world", transform: { ...frame, position: { ...frame.position, z: 0.6 } } },
      steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 } },
  };
  const planned = prepareTravelClock({ entry: frame, part });
  assert.ok(planned.success);
  const row: Reader.IAction = {
    action: "walk", performer: "a", program: "route", occurrence: { root: "walk", path: [], iterations: [] },
    role: null, overlay: null, entry: 0.4, interval: { start: 0.4, end: 1.9 },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    instants: [{ name: "start", filmSecond: 0.4 }, { name: "end", filmSecond: 1.9 }], events: [], decisive: null,
  };
  const result = prepareHumanTracks(subject, body, [{ row, parts: [part], travel: planned.value }]);
  assert.ok(result.success);
  assert.deepEqual(result.value.footfalls.map((row) => row.filmSecond), [0.9, 1.4, 1.9]);
  const end = result.value.at(1.9, false);
  assert.equal(end.route?.root.position.z, 0.6);
  for (const second of [1.9, 0.5, 1.4, 1, 0.9, 1.5, 1.9]) {
    const sample = result.value.at(second, false);
    assert.deepEqual(sample.errors, []);
    assert.equal(sample.limbs.length, 2);
    assert.ok(sample.limbs.every((limb) => limb.positionErrorMetres <= 0.001));
  }
  assert.deepEqual(result.value.at(1.9, false), end);
  const contacts = result.value.contacts;
  assert.deepEqual(contacts.map(({ part, start, end }) => [part, start, end]), [
    ["leftFoot", 0.4, 0.5], ["rightFoot", 0.4, 1], ["leftFoot", 0.9, 1.5], ["rightFoot", 1.4, 1.9],
  ]);
  const hold = prepareHumanTracks(subject, body, [{ row, parts: [part], travel: planned.value }, {
    row: { ...row, action: "hold", entry: 1.9, interval: { start: 1.9, end: 2.9 },
      instants: [{ name: "start", filmSecond: 1.9 }, { name: "end", filmSecond: 2.9 }] },
    parts: [{ type: "entered", props: { require: { planted: ["left", "right"] } } }],
  }]);
  assert.ok(hold.success);
  assert.deepEqual(hold.value.contacts.slice(contacts.length).map(({ part, start, end }) => [part, start, end]),
    [["rightFoot", 1.9, 2.9], ["leftFoot", 1.9, 2.9]]);
  const cut = prepareHumanTracks(subject, body, [{ row: { ...row, interval: { start: 0.4, end: 1.2 } },
    parts: [part], travel: planned.value }]);
  assert.ok(cut.success);
  assert.deepEqual(cut.value.footfalls.map((f) => f.filmSecond), [0.9]);
  assert.deepEqual(cut.value.contacts.map(({ part, start, end }) => [part, start, end]), [
    ["leftFoot", 0.4, 0.5], ["rightFoot", 0.4, 1], ["leftFoot", 0.9, 1.2],
  ]);
  assert.deepEqual(cut.value.at(1.3, false).route?.root, cut.value.at(1.2, true).route?.root);
  const sites = new Map(body.sites);
  for (const side of ["left", "right"] as const)
    for (const [i, key] of ["heel", "ball", "toe"].entries())
      sites.set(key + (side === "left" ? "Left" : "Right"), {
        bone: side === "left" ? "leftFoot" : "rightFoot",
        frame: { ...frame, position: { x: 0, y: -0.1, z: (i - 1) * 0.1 } },
      });
  const plan = prepareRootTracks(subject, [], [], row.interval, [], body, result.value);
  function peaks(contacts: readonly Reader.IContact[]) {
    const reader = preparePerformanceReader({
      actions: [row], events: [], cues: [], custody: [], contacts, interactions: [], simulations: [],
    }, row.interval, (instant) => {
      const sample = plan.sample(instant);
      assert.deepEqual(sample.errors, []);
      return { success: true, value: { filmSecond: instant.filmSecond, performers: [sample.subject],
        shapes: [], flights: [], inHand: [], effects: [], groupContacts: [] } };
    }, undefined, undefined, undefined, new Map([["a", { ...body, sites }]]));
    return plantPeaks(reader, { subject: "a", rate: { numerator: 24, denominator: 1 } });
  }
  const measured = peaks(contacts);
  assert.ok(measured.success && measured.value.slip && measured.value.grounded, JSON.stringify(measured));
  assert.ok(measured.value.slip.value <= 0.001 && measured.value.grounded.value <= 0.001, JSON.stringify(measured.value));
  const free = peaks([]);
  assert.ok(free.success);
  assert.deepEqual(free.value, { slip: null, grounded: null });
});

test("coaxial forearm twist transfer tolerates machine roundoff on the hand bone offset", () => {
  const base = rig();
  const skeleton: IAutoMovieSkeleton = {
    id: base.skeleton!.id,
    bones: base.skeleton!.bones.map((bone) => bone.bone === "rightHand"
      ? { ...bone, rest: { ...bone.rest, translation: { x: -0.225, y: 0, z: -4.163336342344337e-17 } } }
      : bone),
  };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const body: IRig = {
    ...base, human: true, skeleton,
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
  const solve = prepareLimbFit(body, "rightArm")!;
  const bones = body.resolve!(rest);
  const hand = bones[Index.rightHand]!;
  const bend = Rigid.preparePoint(frame)(bones[Index.rightLowerArm]! .worldPosition);
  const point = Rigid.preparePoint(frame)(hand.worldPosition);
  // 25 degrees of forearm pronation around the coaxial X twist axis must transfer to rightLowerArm.twist.
  const twist = { x: Math.sin(12.5 * Math.PI / 180), y: 0, z: 0, w: Math.cos(12.5 * Math.PI / 180) };
  const target = {
    point: { x: point.x + 0.15, y: point.y, z: point.z + 0.25 },
    bend: { x: bend.x, y: bend.y, z: bend.z - 0.2 },
    rotation: twist,
    reach: "exact" as const,
  };
  const fitted = solve(frame, rest, bones, target, "chestPass");
  const wristJoint = fitted.value!.pose.joints.find((j) => j.bone === "rightHand");
  const elbowJoint = fitted.value!.pose.joints.find((j) => j.bone === "rightLowerArm");
  assert.equal(wristJoint?.twist ?? 0, 0);
  assert.ok(Math.abs(elbowJoint?.twist ?? 0) > 10, `expected forearm to absorb twist, got ${elbowJoint?.twist}`);
  assert.ok(fitted.success || !fitted.errors.some((e) => e.segments.includes("twist")), fitted.success ? undefined : JSON.stringify(fitted.errors));
});

test("a completed walk bakes its standing leg exit so a subsequent leg goal has no base conflict", () => {
  const body = { ...rig(), human: true };
  const subject: Reader.ISubject = {
    id: "a", root: frame, motion: null, placement: null, bones: body.resolve!(rest), frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const part: Extract<IHumanAction.Part, { type: "travel" }> = {
    type: "travel", props: { start: "start", end: "end", arrivalFacing: "path",
      target: { type: "world", transform: { ...frame, position: { ...frame.position, z: 0.6 } } },
      steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 } },
  };
  const planned = prepareTravelClock({ entry: frame, part });
  assert.ok(planned.success);
  const walkRow: Reader.IAction = {
    action: "walk", performer: "a", program: "route", occurrence: { root: "walk", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 1.5 },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    instants: [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: 1.5 }], events: [], decisive: null,
  };
  const kickRow: Reader.IAction = {
    ...walkRow, action: "kick", program: "kickBall", occurrence: { root: "kick", path: [], iterations: [] },
    entry: 1.5, interval: { start: 1.5, end: 2.5 },
    instants: [{ name: "start", filmSecond: 1.5 }, { name: "end", filmSecond: 2.5 }],
  };
  const tracks = prepareHumanTracks(subject, body, [
    { row: walkRow, parts: [part], travel: planned.value },
    { row: kickRow, parts: [{ type: "enteredStanding", props: {} }] },
  ]);
  assert.ok(tracks.success);
  const after = tracks.value.at(1.8, false);
  assert.deepEqual(after.errors, []);
  assert.equal(after.limbs.length, 0);
  const baseAtKick: Reader.ISubject = { ...subject, root: after.route!.root, bones: after.bones, motion: after.motion, limbs: after.limbs };
  const goalTrack: IGoalTrack = {
    performer: "a", action: "kick", limb: "leftLeg", start: 1.5, end: 2.5,
    at(_instant, owner) {
      const ankle = Rigid.preparePoint(owner.root)(owner.bones![Index.leftFoot]!.worldPosition);
      const knee = Rigid.preparePoint(owner.root)(owner.bones![Index.leftLowerLeg]!.worldPosition);
      return { success: true, value: { point: { ...ankle, y: ankle.y + 0.1, z: ankle.z + 0.1 },
        bend: { ...knee, z: knee.z + 0.3 }, reach: "exact" } };
    },
  };
  const fits = prepareGoalFits([goalTrack], new Map([["a", body]]), 2.5);
  assert.ok(fits.success);
  const applied = fits.value.get("a")!({ filmSecond: 1.8 }, baseAtKick);
  assert.ok(applied.success, applied.success ? undefined : JSON.stringify(applied.errors));
});

test("prepareArmPath midpoint guidance hits both endpoints and the Cartesian midpoint with bounded rates", () => {
  const body = rig();
  const startPose: IAutoMoviePose = {
    ...rest,
    joints: [
      { bone: "rightUpperArm", flexion: 60, abduction: 20, twist: -30 },
      { bone: "rightLowerArm", flexion: 110, abduction: 0, twist: 40 },
      { bone: "rightHand", flexion: 10, abduction: 0, twist: 0 },
    ],
  };
  const midPose: IAutoMoviePose = {
    ...rest,
    joints: [
      { bone: "rightUpperArm", flexion: 15, abduction: 25, twist: -10 },
      { bone: "rightLowerArm", flexion: 45, abduction: 0, twist: 15 },
      { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 },
    ],
  };
  const endPose: IAutoMoviePose = {
    ...rest,
    joints: [
      { bone: "rightUpperArm", flexion: 0, abduction: 4, twist: 0 },
      { bone: "rightLowerArm", flexion: 12, abduction: 0, twist: 0 },
      { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 },
    ],
  };
  const path = prepareArmPath("right", body, 0, 0.2, startPose, endPose,
    undefined, false, false, false, undefined, undefined, midPose);
  const at0 = path(0, rest, frame).pose.joints.find((j) => j.bone === "rightLowerArm")!;
  const atMid = path(0.1, rest, frame).pose.joints.find((j) => j.bone === "rightLowerArm")!;
  const at1 = path(0.2, rest, frame).pose.joints.find((j) => j.bone === "rightLowerArm")!;
  assert.ok(Math.abs(at0.flexion! - 110) < 1e-9);
  assert.ok(Math.abs(atMid.flexion! - 45) < 1e-9);
  assert.ok(Math.abs(at1.flexion! - 12) < 1e-9);
  assert.ok(path.rates.get("rightLowerArm")! > 0);
});

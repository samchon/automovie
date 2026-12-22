import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { ISupportTrack } from "./ISupportTrack";
import { prepareSupport } from "./prepareSupport";
import { supportExit } from "./supportExit";
import { supportSites } from "./supportSites";

type Part = Extract<IHumanAction.Part, { type: "support" | "footwork" | "stepShuffle" | "stepLunge" }>;

const origin = { x: 0, y: 0, z: 0 };
const root: Frame = { position: origin, rotation: Q.identity() };
// Metre-scale clinical rotations followed by FK and a rigid placement.
const rounding = 1e-12;

function rig(observe?: () => void): IRig {
  function segment(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  const skeleton: IAutoMovieSkeleton = { id: "athlete", bones: [
    segment("hips", null, 0, 1),
    segment("leftUpperLeg", "hips", 0.125, 0), segment("leftLowerLeg", "leftUpperLeg", 0, -0.375),
    segment("leftFoot", "leftLowerLeg", 0, -0.5),
    segment("leftToes", "leftFoot", 0, -0.0625),
    segment("rightUpperLeg", "hips", -0.125, 0), segment("rightLowerLeg", "rightUpperLeg", 0, -0.375),
    segment("rightFoot", "rightLowerLeg", 0, -0.5),
    segment("rightToes", "rightFoot", 0, -0.0625),
    segment("spine", "hips", 0, 0.25),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const sole = { position: { x: 0, y: -0.125, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  return {
    skeleton, stature: 2, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>([
      ["soleLeft", { bone: "leftFoot", frame: sole }], ["soleRight", { bone: "rightFoot", frame: sole }],
      ["ballLeft", { bone: "leftFoot", frame: { ...sole, position: { ...sole.position, z: 0.125 } } }],
      ["ballRight", { bone: "rightFoot", frame: { ...sole, position: { ...sole.position, z: 0.125 } } }],
      ["seat", { bone: "hips", frame: sole }],
      ["back", { bone: "spine", frame: { ...root, position: { x: 0, y: 0.25, z: -0.125 } } }],
    ]),
    resolve(pose) {
      observe?.();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

/** The same body with both soles measured from heel to toe. */
function walker(observe?: () => void): IRig {
  const body = rig(observe);
  const sites = new Map(body.sites);
  for (const side of ["Left", "Right"]) for (const [name, z] of [["heel", -0.125], ["toe", 0.2]] as const) {
    const sole = sites.get("sole" + side)!;
    sites.set(name + side, { ...sole, frame: { ...sole.frame, position: { ...sole.frame.position, z } } });
  }
  return { ...body, sites, measures: new Map([["footBreadth", 0.1]]) };
}

/** Where a point of the sole is while an ankle follows its goal. */
function under(pose: ReturnType<ISupportTrack["at"]>, side: "left" | "right", z: number): IAutoMovieVector3 {
  const { point, rotation } = pose.limbs[`${side}Leg`]!;
  return Rigid.preparePoint({ position: point, rotation: rotation! })({ x: 0, y: -0.125, z });
}

function action(part: Part, end = 6): IHumanAction {
  return { parts: [part], row: {
    action: "exercise", performer: "a", program: "gym", occurrence: { root: "exercise", path: [], iterations: [] },
    role: null, overlay: null, entry: 2, interval: { start: 2, end }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, events: [], decisive: null,
    instants: Object.entries({ start: 2, load: 3, push: 3.25, apex: 3.5, land: 3.75, recover: 4, end: 6 })
      .map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
}

test("a lowered pitched stance keeps the feet fixed and measures pelvis lift against stature", () => {
  const body = rig();
  const part = { type: "support", props: { balance: "free", contacts: [
    { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } },
  ], keys: [
    { time: "load", posture: { joints: {}, lift: -0.035, pitch: 12, roll: 0, yaw: 0 } },
    { time: "push", posture: { trunk: { pitch: 12, lift: -0.035 } } },
    { time: "recover", posture: "entered" },
  ] } } as const;
  const prepared = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  for (const time of [3, 3.25]) {
    const pose = prepared.value.at(time, false);
    assert.ok(vclose(Rigid.preparePoint(pose.root)({ ...origin, y: 1 }), { ...origin, y: 0.93 }, rounding));
    assert.ok(vclose(pose.limbs.leftLeg!.point, { x: 0.125, y: 0.125, z: 0 }, rounding));
  }
  assert.ok(vclose(prepared.value.at(4, false).root.position, origin, rounding));
  assert.ok(!prepareSupport(action(part), part, { ...body, stature: undefined }, root, [], []).success);
});

test("transitioning from a pitched stance back to upright keeps both planted ankles within leg reach", () => {
  const body = rig();
  const part = { type: "support", props: { balance: "free", contacts: [
    { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } },
  ], keys: [
    { time: "load", posture: { joints: {}, lift: -0.02, pitch: 20, roll: 0, yaw: 0 } },
    { time: "recover", posture: "entered" },
  ] } } as const;
  const prepared = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const maxReach = 0.375 + 0.5;
  for (const second of [3, 3.25, 3.5, 3.75, 4]) {
    const pose = prepared.value.at(second, false);
    const leftHip = Rigid.preparePoint(pose.root)({ x: 0.125, y: 1, z: 0 });
    const rightHip = Rigid.preparePoint(pose.root)({ x: -0.125, y: 1, z: 0 });
    const leftDist = Math.hypot(
      leftHip.x - pose.limbs.leftLeg!.point.x,
      leftHip.y - pose.limbs.leftLeg!.point.y,
      leftHip.z - pose.limbs.leftLeg!.point.z,
    );
    const rightDist = Math.hypot(
      rightHip.x - pose.limbs.rightLeg!.point.x,
      rightHip.y - pose.limbs.rightLeg!.point.y,
      rightHip.z - pose.limbs.rightLeg!.point.z,
    );
    assert.ok(leftDist <= maxReach + 1e-12, `leftDist=${leftDist} > ${maxReach} at t=${second}`);
    assert.ok(rightDist <= maxReach + 1e-12, `rightDist=${rightDist} > ${maxReach} at t=${second}`);
  }
});

test("the front edge locates a seated pelvis and both soles stay planted through the rise", () => {
  const body = rig();
  const seat = { at: { x: 0, y: 0.5, z: 0 }, yaw: 0, depth: 0.3 };
  const part = { type: "support", props: { ends: "seated", contacts: [
    { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } },
    { effector: { type: "pelvis" }, target: { type: "seat", seat }, start: "load" },
  ] } } as const;
  const sat = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(sat.success, sat.success ? undefined : JSON.stringify(sat.errors));
  const final = sat.value.at(6, true);
  assert.ok(vclose(final.root.position, { x: 0, y: -0.375, z: -0.28 }, rounding));
  const rise = { type: "standUp", props: { push: "none", times: { seatOff: "load", standing: "recover" } } } as const;
  const prior = sat.value.contacts.map((c) => ({ ...c, start: 1, end: 2 }));
  const base = action(part);
  const placed = { ...base, row: { ...base.row, entryBase: "seated" as const }, parts: [rise] };
  const stood = prepareSupport(placed, rise, body, final.root, final.joints, prior);
  assert.ok(stood.success, stood.success ? undefined : JSON.stringify(stood.errors));
  assert.equal(stood.value.contacts.find((c) => c.kind === "seat")?.end, 3);
  assert.ok(vclose(stood.value.at(4, false).root.position, origin, rounding));
  for (const t of [2, 2.5, 3, 3.5, 4, 6]) {
    const pose = stood.value.at(t, true);
    if (t !== 2) assert.ok(vclose(pose.limbs.leftLeg!.point, { x: 0.125, y: 0.125, z: 0 }, rounding));
  }
  assert.ok(!prepareSupport(placed, rise, body, final.root, final.joints, []).success);
  for (const side of ["left", "right"] as const) {
    const shift = { type: "scoot", props: { side, by: 0.05, times: { seatOff: "load", seatContact: "recover" } } } as const;
    const seated = { ...placed, parts: [shift] };
    const moved = prepareSupport(seated, shift, body, final.root, final.joints, prior);
    assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
    assert.deepEqual(moved.value.contacts.filter((c) => c.kind === "seat").map((c) => [c.start, c.end]),
      [[2, 3], [4, 6]]);
    const offset = side === "left" ? 0.05 : -0.05;
    for (const t of [4, 3, 3.5, 6, 2]) {
      const pose = moved.value.at(t, false);
      assert.ok(nclose(pose.root.position.x, t <= 3 ? 0 : t >= 4 ? offset : offset / 2, rounding));
      assert.equal(pose.root.position.y > final.root.position.y, t === 3.5);
      assert.ok(vclose(pose.limbs.leftLeg!.point, { x: 0.125, y: 0.125, z: 0 }, rounding));
    }
    assert.ok(!prepareSupport(seated, shift, body, final.root, final.joints, []).success);
  }
});

test("held support transfers keep the sole's entered orientation through the move", () => {
  const held = { type: "held", prop: "aid", site: "tip" } as const;
  const left = { type: "foot", side: "left" } as const;
  const part = { type: "support", props: { ends: "standing", contacts: [
    { effector: left, end: "push", lift: 0.0625 },
    { effector: left, start: "land", lift: 0.0625, target: { type: "offset", axes: "world",
      of: { type: "site", site: "soleLeft" }, transform: { ...root, position: { ...origin, z: 0.25 } } } },
    { effector: { type: "foot", side: "right" } },
    { effector: held, end: "load", lift: 0.125 },
    { effector: held, start: "push", lift: 0.125, target: { type: "site", entity: "aid", site: "tip" } },
  ] } } as const;
  const move: IHumanAction = { ...action(part), parts: [part, { type: "gripOn", props: {
    side: "right", time: "load", target: { type: "site", entity: "aid", site: "grip" },
  } }] };
  let calls: number = 0;
  const source: IRig = walker(() => ++calls);
  const sites = new Map(source.sites);
  // A half turn about Z from trigonometric FK has a residual cosine,
  // and the metre-scale subtraction can leave a sub-ulp floor gap.
  sites.set("soleLeft", { bone: "leftFoot", frame: {
    rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180),
    position: { x: 0, y: -0.125 + Number.EPSILON, z: 0 },
  } });
  const result = prepareSupport(move, part, { ...source, sites }, root, [], []);
  const cuff = { id: "cuff", kind: "circular-aperture", aperture: 0.08, extent: null,
    frame: { translation: origin, rotation: root.rotation, scale: { x: 1, y: 1, z: 1 } } } as const;
  const missing = prepareSupport(move, part, { ...source, human: true, sites }, root, [], [], undefined, {
    declarations: [{ id: "aid", points: {}, frame: root }],
    participants: new Map([["aid", { subject: "aid", points: {}, frame: root, affordances: [cuff] }]]),
    sites: new Map([["aid", new Map([["cuff", root]])]]),
  });
  assert.ok(!missing.success && missing.errors[0]!.kind === "reference");
  assert.ok(result.success);
  const count: number = calls;
  // The heel comes up over the time of the swing before the foot leaves at 3.25 s.
  for (const second of [6, 2.75, 4.1, 2]) {
    const leg = result.value.at(second, false).limbs.leftLeg!;
    assert.ok(nclose(leg.point.y, 0.125, rounding));
    assert.ok(nclose(leg.point.z, second < 3 ? 0 : 0.25, rounding));
    assert.ok(nclose(Math.abs(leg.rotation!.w), 1, rounding));
  }
  assert.ok(under(result.value.at(3.5, false), "left", 0).y > 0.05);
  assert.equal(calls, count);
  assert.ok(!prepareSupport(action(part), part, walker(), root, [], []).success);
  sites.set("soleLeft", { bone: "leftFoot", frame: root });
  assert.ok(!prepareSupport(move, part, { ...source, sites }, root, [], []).success);
});

const step = {
  side: "left", leave: "load", time: "land",
  target: { type: "offset", of: { type: "root", entity: "line" },
    transform: { ...root, position: { x: 0.125, y: 0, z: 0.625 } } },
} as const;
const walk = { type: "footwork", props: { start: "start", end: "end",
  on: "line", steps: [step], lift: { stature: 0.05 } } } as const;

test("a floor step lifts clear before advancing and completes its transfer before landing", () => {
  const part: Part = { type: "footwork", props: { start: "start", end: "end", lift: 0.04,
    steps: [{ side: "left", leave: "load", time: "end", point: "sole",
      target: { type: "world", transform: { ...root, position: { x: 0.125, y: 0, z: 0.3 } } } }] } };
  const plan = prepareSupport(action(part), part, walker(), root, [], []);
  assert.ok(plan.success);
  // It leaves over the ball, passes and lands on the heel.
  const leaves = under(plan.value.at(3, true), "left", 0.125);
  assert.ok(vclose(leaves, { x: 0.125, y: 0, z: 0.125 }, rounding));
  assert.ok(vclose(under(plan.value.at(3.1, false), "left", 0.125), leaves, 0.006));
  const passes = under(plan.value.at(4.5, false), "left", 0);
  assert.ok(passes.y > 0.035 && passes.z > 0.05 && passes.z < 0.25);
  const lands = under(plan.value.at(6, false), "left", -0.125);
  assert.ok(vclose(lands, { x: 0.125, y: 0, z: 0.175 }, rounding));
  assert.ok(!prepareSupport(action(part), part, rig(), root, [], []).success);
});

test("a trailing foot rolls over its ball until it leaves and lands with the full sole after", () => {
  const part: Part = { type: "footwork", props: { start: "start", end: "end", lift: 0.04,
    steps: [
      { side: "left", leave: "start", time: "load", point: "sole",
        target: { type: "world", transform: { ...root, position: { x: 0.125, y: 0, z: 0.6 } } } },
      { side: "right", leave: "push", time: "recover", point: "sole",
        target: { type: "world", transform: { ...root, position: { x: -0.125, y: 0, z: 0.25 } } } },
    ] } };
  const plan = prepareSupport(action(part), part, walker(), root, [], []);
  assert.ok(plan.success);
  for (const time of [3.24, 3.125, 3]) {
    const pose = plan.value.at(time, false);
    assert.ok(vclose(under(pose, "right", 0.125), { x: -0.125, y: 0, z: 0.125 }, rounding));
    if (time > 3) assert.ok(pose.limbs.rightLeg!.point.y > 0.125);
  }
  assert.ok(vclose(plan.value.at(5, false).limbs.rightLeg!.point, { x: -0.125, y: 0.125, z: 0.25 }, rounding));
});

test("a long trailing advance keeps pelvis travel bounded and velocity consistent through swing", () => {
  const instants = [
    { name: "start", filmSecond: 0.8 },
    { name: "chamber", filmSecond: 0.95 },
    { name: "rearLift", filmSecond: 0.975 },
    { name: "impact", filmSecond: 1.2 },
    { name: "end", filmSecond: 1.53 },
  ];
  const part: Part = { type: "footwork", props: { start: "start", end: "end", lift: 0.04,
    steps: [
      { side: "left", leave: "start", time: "chamber", point: "sole",
        target: { type: "world", transform: { ...root, position: { x: 0.125, y: 0, z: 0.7 } } } },
      { side: "right", leave: "rearLift", time: "impact", point: "sole",
        target: { type: "world", transform: { ...root, position: { x: -0.125, y: 0, z: 0.26 } } } },
    ] } };
  const baseAction = action(part, 1.53);
  const strikeStep: IHumanAction = { ...baseAction, row: { ...baseAction.row, entry: 0.8,
    interval: { start: 0.8, end: 1.53 }, instants } };
  const plan = prepareSupport(strikeStep, part, walker(), root, [], []);
  assert.ok(plan.success, plan.success ? undefined : JSON.stringify(plan.errors));
  // The pelvis comes to rest over both feet, after the second one has landed.
  const settled = plan.value.at(1.53, false).root.position.z;
  assert.ok(nclose(settled, 0.48, rounding));
  let previousZ = plan.value.at(0.8, false).root.position.z;
  let previousStep = 0;
  let maxReversal = 0;
  for (let k = 20; k <= 30; ++k) {
    const t = k / 24;
    const pose = plan.value.at(t, false);
    const step = pose.root.position.z - previousZ;
    if (previousStep > 0 && step < 0) maxReversal = Math.max(maxReversal, Math.min(previousStep, -step));
    previousStep = step;
    previousZ = pose.root.position.z;
    assert.ok(pose.root.position.z <= settled + 0.025, `pelvis overshoots its rest at ${t}: ${pose.root.position.z} vs ${settled}`);
    for (const z of [-0.125, 0.125]) assert.ok(under(pose, "right", z).y >= -rounding);
  }
  assert.ok(maxReversal < 0.015, `pelvis reversal ${maxReversal} m`);
  const h = 1e-6;
  for (const t of [1.02, 1.0875, 1.15]) {
    const pose = plan.value.at(t, false);
    const before = plan.value.at(t - h, false).root.position;
    const after = plan.value.at(t + h, false).root.position;
    assert.ok(pose.velocity);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(pose.velocity[axis], (after[axis] - before[axis]) / (2 * h), 1e-5));
  }
});

test("a tandem swing clears the line before passing the stance ankle", () => {
  const foot = (side: "left" | "right", time: string, z: number) => ({
    side, time, target: { ...step.target, transform: { ...root, position: { x: 0, y: 0, z } } },
  });
  const tandem = { ...walk, props: { ...walk.props, lift: 0.04, steps: [
    foot("right", "load", 0.3), foot("left", "recover", 0.6), foot("right", "end", 0.9),
  ] } };
  let reads = 0;
  const plan = prepareSupport(action(tandem), tandem, walker(), root, [], [], () => {
    ++reads;
    return root;
  });
  assert.ok(plan.success);
  // A 270 mm long and 100 mm wide foot clears the one that stands at 0.475 m
  // beside it, or lies whole behind or before it, however it is rolled.
  let passes = 0;
  for (let frame = 0; frame <= 48; ++frame) {
    const pose = plan.value.at(4 + frame / 24, false);
    const [heel, toe] = [under(pose, "right", -0.135), under(pose, "right", 0.135)] as const;
    const beside = Math.min(-heel.x, -toe.x) >= 0.1 - rounding;
    if (beside) ++passes;
    assert.ok(beside || Math.max(heel.z, toe.z) <= 0.34 || Math.min(heel.z, toe.z) >= 0.61, `${heel.x} at ${heel.z} to ${toe.z}`);
  }
  assert.ok(passes > 0);
  assert.ok(nclose(under(plan.value.at(6, false), "right", -0.125).x, 0, rounding));
  assert.equal(reads, 1);
});

test("a footfall in the support frame retains its measured socket across seeks and cuts", () => {
  let reads = 0;
  const body = walker(() => ++reads);
  const base = { ...root, position: { ...origin, x: 2 } };
  const plan = action(walk);
  let placements = 0;
  const result = prepareSupport(plan, walk, body, base, [], [], (id) => {
    ++placements;
    return id === "line" ? base : undefined;
  });
  assert.ok(result.success);
  assert.equal(placements, 1);
  const { at, footfalls, contacts } = result.value;
  assert.equal(footfalls.length, 1);
  assert.ok(vclose(footfalls[0]!.point, { x: 2.125, y: 0, z: 0.625 }, rounding));
  // The root keeps its place over the middle of the feet. The solve lowers it as far as the legs need.
  assert.ok(vclose(at(6, false).root.position, { x: 2, y: 0, z: 0.25 }, rounding));
  assert.ok(at(3.75, false).limbs.leftLeg?.planted);
  assert.equal(at(3.75, true).limbs.leftLeg?.planted, false);
  for (const t of [3.25, 3.375, 2, 3.375]) {
    const goal = at(t, false).limbs.rightLeg;
    assert.ok(goal?.planted && vclose(goal.point, { x: 1.875, y: 0.125, z: 0 }, rounding));
  }
  assert.ok(under(at(3.375, false), "left", 0).y > 0.09);
  // One pose measures the entered body and one its rest.
  assert.equal(reads, 2);
  // The foot rolls off its ball and down from its heel, without a gap between.
  const left = contacts.filter((c) => c.part === "leftFoot");
  assert.deepEqual([left[0]!.start, left.at(-1)!.end], [2, 6]);
  assert.deepEqual(left.slice(1).flatMap((c, k) => c.start === left[k]!.end ? [] : [[left[k]!.end, c.start]]), [[3, 3.75]]);
  assert.ok(contacts.every((c) => c.support.kind === "prop" && c.support.subject === "line"));
  const prefix = prepareSupport(action(walk, 3.375), walk, body, base, [], [], () => base);
  assert.ok(prefix.success);
  assert.equal(prefix.value.footfalls.length, 0);
  assert.ok(prefix.value.contacts.every((c) => c.end <= 3.375));
  assert.ok(vclose(prefix.value.at(3.375, true).root.position, at(3.375, true).root.position, rounding));
});

test("a lunge holds until its recovery cue independently of later unrelated instants", () => {
  for (const side of ["left", "right"] as const) {
    const part: Part = { type: "stepLunge", props: {
      side, travel: 0.25, start: "start", time: "load", recover: "push", back: "end",
    } };
    const result = prepareSupport(action(part), part, walker(), root, [], []);
    assert.ok(result.success, JSON.stringify(result));
    const { at, contacts } = result.value;
    const limb = side === "left" ? "leftLeg" : "rightLeg";
    const own = contacts.filter((c) => c.part === side + "Foot");
    assert.ok(own.some((c) => c.start === 3) && own.some((c) => c.end === 3.25));
    assert.ok(at(3.125, false).limbs[limb]!.planted);
    assert.ok(!at(3.75, false).limbs[limb]!.planted);
    assert.ok(vclose(at(6, false).limbs[limb]!.point, at(2, false).limbs[limb]!.point, rounding));
    for (const recover of ["start", "end", "absent"])
      assert.ok(!prepareSupport(action(part), { ...part, props: { ...part.props, recover } }, walker(), root, [], []).success);
  }
});

test("a shuffle opens on the near side and restores the stance at each landing", () => {
  const shuffle: Part = { type: "stepShuffle", props: {
    start: "start", end: "load", follow: { start: "load", end: "recover", type: "step" },
    travel: { x: -0.5, y: 7, z: 0 }, count: 2,
  } };
  const plan: IHumanAction = action(shuffle);
  const placed: IHumanAction = { ...plan, row: { ...plan.row, instants: [...plan.row.instants,
    { name: "step1", filmSecond: 4 }, { name: "step2", filmSecond: 6 }] } };
  const result = prepareSupport(placed, shuffle, walker(), root, [], []);
  assert.ok(result.success);
  const { at, footfalls, contacts } = result.value;
  assert.deepEqual(footfalls.map((f) => [f.foot, f.filmSecond]), [
    ["rightFoot", 3], ["leftFoot", 4], ["rightFoot", 5], ["leftFoot", 6],
  ]);
  for (const second of [6, 2, 4, 6]) {
    const pose = at(second, false);
    // The body falls toward the next step before the last one has settled.
    assert.ok(vclose(pose.root.position, { ...origin, x: (2 - second) / 4 }, second === 4 ? 0.1 : rounding));
    assert.ok(nclose(pose.limbs.leftLeg!.point.x - pose.limbs.rightLeg!.point.x, 0.25, rounding));
  }
  assert.equal(contacts.filter((c) => c.end === 6).length, 2);
  assert.ok(at(2.5, false).limbs.rightLeg!.point.y > 0.125);
  assert.ok(at(2.5, false).limbs.leftLeg!.planted);
  const drag = prepareSupport(placed, { ...shuffle, props: { ...shuffle.props,
    follow: { type: "drag", start: "start", end: "recover" } } }, walker(), root, [], []);
  assert.ok(drag.success);
  assert.deepEqual(drag.value.footfalls.map((f) => f.filmSecond), [3, 5]);
  assert.ok(drag.value.contacts.some((c) => c.kind === "bear" && c.start === 2 && c.end === 4));
  assert.ok(vclose(drag.value.at(6, false).root.position, { ...origin, x: -1 }, rounding));
  for (const change of [{ first: "left" as const }, { travel: { x: Infinity, y: 0, z: 0 } }])
    assert.ok(!prepareSupport(placed, { ...shuffle, props: { ...shuffle.props, ...change } }, walker(), root, [], []).success);
});

test("clearance is a dependency of a swing only", () => {
  const part: Part = { type: "footwork", props: { start: "start", end: "end", steps: [step] } };
  function bind(move: Part, defaults: Reader.IAction["defaults"] = []) {
    const input = action(move);
    return prepareSupport({ ...input, row: { ...input.row, defaults } }, move, walker(), root, [], [], () => root);
  }
  assert.ok(!bind(part).success);
  assert.ok(!bind(part, [{ key: "step.clearance", source: { type: "provisional", missing: "measurement" },
    overridden: false, value: 0.1, unit: "m" }]).success);
  const sourced = bind(part, [{ key: "step.clearance", source: { type: "cited", citation: "Fixture measurement" },
    overridden: true, value: 0.125, unit: "m" }]);
  assert.ok(sourced.success);
  const { rotation } = sourced.value.at(3.375, false).limbs.leftLeg!;
  // The rolling point is a sole's length share off the middle that rises by the clearance.
  const share: number = Math.abs(Q.rotateVector(rotation!, { x: 0, y: 0, z: 0.125 }).y);
  assert.ok(nclose(under(sourced.value.at(3.375, false), "left", 0).y, 0.125, share + 0.002));
  for (const extra of [{ slide: true }, { stay: 0.5 }]) {
    const result = bind({ type: "footwork", props: { ...part.props, steps: [{ ...step, ...extra }] } });
    assert.ok(result.success);
    assert.equal(result.value.footfalls.length, 0);
    const goal = result.value.at(3.375, false).limbs.leftLeg!;
    assert.ok(nclose(goal.point.y, 0.125, rounding));
    assert.equal(goal.planted, !extra.slide);
  }
});

test("dip returns to the entry height and a backwards step refuses", () => {
  const part: Part = { type: "footwork", props: { start: "start", end: "end", steps: [],
    sink: [{ time: "land", depth: 0.125 }] } };
  const result = prepareSupport(action(part), part, walker(), root, [], []);
  assert.ok(result.success);
  assert.ok(nclose(result.value.at(3.75, false).root.position.y, -0.125, rounding));
  assert.ok(vclose(result.value.at(6, true).root.position, origin, rounding));
  // A step out of reach is the solve's to judge, not the reference's.
  for (const time of ["load", "start"]) {
    const invalid: Part = { type: "footwork", props: { ...part.props, steps: [{ ...step, time }], lift: 0.1 } };
    assert.ok(!prepareSupport(action(invalid), invalid, walker(), root, [], [], () => root).success);
  }
});

const feet = (["left", "right"] as const).map((side) => ({ effector: { type: "foot" as const, side } }));

test("a static key checks the fitted centre of mass against the actual bearings", () => {
  const part: Part = { type: "support", props: { contacts: feet, keys: [{ time: "start", posture: "entered" }] } };
  function balance(z: number, full = false) {
    const source = rig();
    const sites = new Map(source.sites);
    if (full) for (const side of ["Left", "Right"]) {
      const sole = sites.get("sole" + side)!;
      for (const [name, offset] of [["heel", -0.125], ["toe", 0.25]] as const)
        sites.set(name + side, { ...sole, frame: { ...sole.frame, position: {
          ...sole.frame.position, z: offset, y: name === "toe" ? -0.1 : -0.125,
        } } });
    }
    const body: IRig = { ...source, sites, segments: {
      id: "fixture", mass: 1, centerOfMass: { x: 0, y: 1, z }, provenance: "Single mass at pelvis",
      segments: [{ bone: "hips", mass: 1, neutral: root, centerOfMass: { ...origin, z }, shapes: [],
        inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: root.rotation }],
      joints: [],
    } };
    return prepareSupport(action(part), part, body, root, [], []);
  }
  assert.ok(balance(0).success);
  // G5 unified Physics balance service shares FILM_REFINEMENT across solver and gate.
  assert.ok(balance(Film.FILM_REFINEMENT / 2).success);
  assert.ok(!balance(Film.FILM_REFINEMENT * 2).success);
  assert.ok(!balance(0.125).success);
  assert.ok(balance(0.125, true).success);
  assert.ok(!balance(0.25, true).success);
  assert.ok(!prepareSupport(action(part), part, rig(), root, [], []).success);
});

test("a raised landing uses the ballistic root and the arriving sole's world velocity", () => {
  const dip = { both: { knee: 90, ankle: 90 } };
  const part: Part = { type: "support", props: {
    balance: "free", ends: "standing", flights: [{ start: "push", end: "land" }],
    contacts: feet.flatMap((c) => [
      { ...c, end: "push" },
      { ...c, start: "land", target: { type: "world" as const, transform: {
        ...root, position: { x: c.effector.side === "left" ? 0.125 : -0.125, y: 0.125, z: 0.25 },
      } } },
    ]),
    keys: [
      { time: "load", posture: dip, stop: true }, { time: "push", posture: "entered" },
      { time: "land", posture: "entered" }, { time: "recover", posture: dip, stop: true },
      { time: "end", posture: "entered" },
    ],
  } };
  const body = rig();
  const result = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(result.success);
  const { at, knots, footfalls } = result.value;
  assert.ok(knots.some((t) => nclose(t, 3.5 + 0.25 / 9.80665, rounding)));
  const mid = at(3.5, false);
  assert.ok(nclose(mid.root.position.y, 0.0625 + 9.80665 / 32, rounding));
  assert.ok(nclose(mid.velocity!.y, 0.25, rounding));
  assert.deepEqual(mid.limbs, {});
  const lifted: Part = { type: "support", props: { ...part.props, keys: [
    ...part.props.keys!.slice(0, 2), { time: "apex", posture: dip }, ...part.props.keys!.slice(2),
  ] } };
  const keyed = prepareSupport(action(lifted), lifted, body, root, [], []);
  assert.ok(keyed.success);
  for (const t of [3.375, 3.5, 3.625]) {
    const pose = keyed.value.at(t, false);
    assert.ok(vclose(pose.root.position, at(t, false).root.position, rounding));
    assert.ok(vclose(pose.velocity!, at(t, false).velocity!, rounding));
  }
  const landing = at(3.75, true);
  assert.ok(vclose(landing.root.position, { x: 0, y: 0.125, z: 0.25 }, rounding));
  assert.ok(nclose(landing.velocity!.y, 0.25 - 9.80665 / 4, rounding));
  assert.ok(at(3.75, false).limbs.leftLeg?.planted);
  assert.equal(footfalls.length, 2);
  const event = footfalls.find((f) => f.foot === "leftFoot")!;
  function sole(second: number) {
    const pose = at(second, true);
    const bones = body.resolve!({ skeleton: body.skeleton!.id, root: null, joints: [...pose.joints] });
    return Rigid.preparePoint(pose.root)(rigSite(body, bones, "soleLeft")!.position);
  }
  // Second-order backward differences of metre-scale FK over a quarter-second
  // bend. A 10 microsecond step limits truncation and roundoff to 1e-6 m/s.
  const h = 1e-5;
  const a = sole(3.75), b = sole(3.75 - h), c = sole(3.75 - 2 * h);
  assert.ok(vclose(a, event.point, rounding));
  assert.ok(!vclose(event.velocity, landing.velocity!, rounding));
  const bound = result.value.footSpeed!("leftFoot", 0.125, 3.5, 3.75);
  assert.ok(bound !== null && bound >= Math.hypot(event.velocity.x, event.velocity.y, event.velocity.z));
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(nclose(event.velocity[axis], (3 * (a[axis] - b[axis]) - (b[axis] - c[axis])) / (2 * h), 1e-6));
  const prefix = action(part, 3.5);
  const cut = prepareSupport(prefix, part, body, root, [], []);
  assert.ok(cut.success);
  assert.equal(supportExit(part, prefix.row), "airborne");
  assert.equal(cut.value.footfalls.length, 0);
  assert.equal(cut.value.footSpeed!("leftFoot", 0.125, 3.25, 3.75), null);
  assert.ok(cut.value.contacts.every((c) => c.end <= 3.25));
  assert.ok(vclose(cut.value.at(3.5, true).root.position, mid.root.position, rounding));
  const onImpact = prepareSupport(action(part, 3.75), part, body, root, [], []);
  assert.ok(onImpact.success);
  assert.equal(onImpact.value.footfalls.length, 2);
  assert.equal(onImpact.value.contacts.filter((c) => c.start === 3.75 && c.end === 3.75).length, 2);
});

test("both feet and toes have interval bounds across successive hops", () => {
  const crouch = { both: { knee: 90, ankle: 90 } };
  const part: Part = { type: "support", props: {
    stances: [
      { time: "start", contacts: feet }, { time: "push", contacts: [] }, { time: "land", contacts: feet },
      { time: "again", contacts: [] }, { time: "down", contacts: feet },
    ],
    flights: [{ start: "push", end: "land" }, { start: "again", end: "down" }],
    keys: [
      { time: "load", posture: crouch, stop: true }, { time: "push", posture: "entered" },
      { time: "land", posture: "entered" }, { time: "recover", posture: crouch, stop: true },
      { time: "again", posture: "entered" }, { time: "down", posture: "entered" },
      { time: "end", posture: crouch, stop: true },
    ],
    balance: "free",
  } };
  const input = action(part, 5);
  const instants = [...input.row.instants.filter((i) => i.name !== "end"),
    { name: "again", filmSecond: 4.25 }, { name: "down", filmSecond: 4.75 }, { name: "end", filmSecond: 5 }];
  const result = prepareSupport({ ...input, row: { ...input.row, instants } }, part, rig(), root, [], []);
  assert.ok(result.success);
  const { footSpeed, knots, footfalls } = result.value;
  assert.ok(footSpeed);
  assert.equal(footfalls.length, 4);
  assert.ok(knots.includes(3.5) && knots.includes(4.5));
  for (const bone of ["leftFoot", "leftToes", "rightFoot", "rightToes"] as const) {
    assert.equal(footSpeed(bone, 0.125, 3.75, 4.25), 0);
    const first = footSpeed(bone, 0.125, 3.25, 3.75);
    const second = footSpeed(bone, 0.125, 4.25, 4.75);
    assert.ok(first !== null && first >= 9.80665 / 4);
    assert.ok(second !== null && second >= 9.80665 / 4);
    assert.equal(footSpeed(bone, 0.125, 3.25, 4.75), Math.max(first, second));
  }
  assert.equal(footSpeed("hips", 1, 3.25, 4.75), null);
});

test("the entered feet remain pinned through a delayed first stance", () => {
  const part: Part = { type: "support", props: {
    balance: "free", stances: [{ time: "push", contacts: [feet[1]!] }],
    keys: [{ time: "load", posture: { both: { knee: 90, ankle: 90 } } }, { time: "push", posture: "entered" }],
  } };
  const input = action(part);
  assert.deepEqual(supportSites(input), ["soleLeft", "soleRight"]);
  const entered: Reader.IContact[] = (["leftFoot", "rightFoot"] as const).map((part) => ({
    part, kind: "plant", start: 0, end: 2, performer: "a", action: "wait", counterpart: null,
    support: { kind: "ground", height: 0 }, socket: { type: "point", point: { ...origin, y: -0.125 } },
  }));
  const result = prepareSupport(input, part, rig(), root, [], entered);
  assert.ok(result.success);
  const { at, contacts, footfalls } = result.value;
  assert.equal(footfalls.length, 0);
  assert.deepEqual(contacts.map((c) => [c.action, c.start, c.end]), [["exercise", 2, 3.25], ["exercise", 2, 6]]);
  assert.deepEqual(contacts[0]!.socket, entered[0]!.socket);
  assert.ok(vclose(at(2.5, false).limbs.leftLeg!.point, { x: 0.125, y: 0.125, z: 0 }, rounding));
  assert.ok(at(3.25, true).limbs.leftLeg?.planted);
  assert.equal(at(3.25, false).limbs.leftLeg, undefined);
  assert.ok(at(3.25, false).limbs.rightLeg?.planted);
});

test("a continuous stance keeps its original pin and a later explicit zero lift", () => {
  const part: Part = { type: "support", props: { balance: "free", stances: [
    { time: "start", contacts: feet },
    { time: "load", contacts: [feet[1]!, { ...feet[0]!, lift: 0 }] },
    { time: "push", contacts: [feet[1]!] },
    { time: "land", contacts: feet },
    { time: "end", contacts: feet },
  ] } };
  const result = prepareSupport(action(part), part, rig(), root, [], []);
  assert.ok(result.success);
  assert.deepEqual(result.value.contacts.map((c) => [c.part, c.start, c.end]),
    [["leftFoot", 2, 3.25], ["rightFoot", 2, 6], ["leftFoot", 3.75, 6]]);
  assert.equal(result.value.footfalls.length, 1);
  assert.equal(result.value.at(3.5, false).limbs.leftLeg?.planted, false);
  assert.equal(result.value.at(3.75, false).limbs.leftLeg?.planted, true);
});

test("a fixed bench pins the back while the trunk turns", () => {
  const part: Part = { type: "support", props: { balance: "free", contacts: [
    { effector: { type: "back" }, target: { kind: "prop", subject: "bench", point: "surface" } },
  ], keys: [
    { time: "start", posture: { pitch: -90, joints: {} } },
    { time: "end", posture: { pitch: -60, joints: { spine: { flexion: -30 } } } },
  ] } };
  const body = rig();
  const target = { ...root, position: { x: 2, y: 0.5, z: -1 } };
  const result = prepareSupport(action(part), part, body, root, [], [],
    (id, site) => id === "bench" && site === "surface" ? target : undefined);
  assert.ok(result.success);
  assert.equal(result.value.contacts[0]?.kind, "lie");
  assert.equal(supportExit(part, action(part).row), "lying");
  assert.deepEqual(supportSites(action(part)), ["back"]);
  for (const second of [6, 4, 2, 3, 4]) {
    const pose = result.value.at(second, false);
    const bones = body.resolve!({ skeleton: body.skeleton!.id, root: null, joints: [...pose.joints] });
    const local = rigSite(body, bones, "back")!;
    assert.ok(vclose(Rigid.preparePoint(pose.root)(local.position), target.position, rounding));
  }
  assert.ok(!prepareSupport(action(part), part, body, root, [], []).success);
});

test("conflicting targets, an empty non-flight span and stopping in flight refuse", () => {
  const support: Part[] = [
    { type: "support", props: { contacts: [...feet,
      { ...feet[0]!, target: { type: "world", transform: root } }] } },
    { type: "support", props: { stances: [
      { time: "start", contacts: feet }, { time: "load", contacts: [] }, { time: "land", contacts: feet },
    ] } },
    { type: "support", props: { contacts: feet, flights: [{ start: "push", end: "land" }] } },
    { type: "support", props: { contacts: feet.flatMap((c) => [{ ...c, end: "push" }, { ...c, start: "land" }]),
      flights: [{ start: "push", end: "land" }], keys: [{ time: "apex", posture: "entered", stop: true }] } },
  ];
  for (const part of support) {
    const refused = prepareSupport(action(part), part, rig(), root, [], []);
    assert.ok(!refused.success && refused.value === null);
  }
});

test("a static two-foot squat whose rigid pitch puts CoM behind the heels engages coupled equilibrium", () => {
  const base = rig();
  const sole = { position: { x: 0, y: -0.125, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const sites = new Map(base.sites);
  sites.set("heelLeft", { bone: "leftFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: -0.04 } } });
  sites.set("heelRight", { bone: "rightFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: -0.04 } } });
  sites.set("toeLeft", { bone: "leftFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: 0.16 } } });
  sites.set("toeRight", { bone: "rightFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: 0.16 } } });
  const body: IRig = {
    ...base,
    human: true,
    sites,
    segments: {
      id: "athlete", mass: 70, centerOfMass: { x: 0, y: 1, z: 0 }, provenance: "squat balance test",
      segments: [
        { bone: "hips", mass: 40, neutral: root, centerOfMass: { x: 0, y: 0, z: -0.06 }, shapes: [],
          inertia: { x: 2, y: 1, z: 2 }, inertiaRotation: Q.identity() },
        { bone: "spine", mass: 30, neutral: root, centerOfMass: { x: 0, y: 0.25, z: 0 }, shapes: [],
          inertia: { x: 2, y: 1, z: 2 }, inertiaRotation: Q.identity() },
      ],
      joints: [],
    },
  };
  const part: Part = {
    type: "support",
    props: {
      contacts: feet,
      keys: [
        { time: "start", posture: "entered", stop: true },
        { time: "load", posture: {
          pitch: 12,
          joints: {
            leftUpperLeg: { flexion: 95 },
            rightUpperLeg: { flexion: 95 },
            leftLowerLeg: { flexion: 105 },
            rightLowerLeg: { flexion: 105 },
          },
        } },
        { time: "recover", posture: "entered", stop: true },
      ],
    },
  };
  const prepared = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const atLoad = prepared.value.at(3, false);
  const bones = body.resolve!({ skeleton: body.skeleton!.id, root: null, joints: [...atLoad.joints] });
  const world = Rigid.preparePoint(atLoad.root);
  for (const side of ["Left", "Right"] as const) {
    const soleSite = rigSite(body, bones, `sole${side}`)!;
    assert.ok(Math.abs(world(soleSite.position).y) <= 1e-3);
  }
});

test("a wide two-foot stance lowers the pelvis onto the reach-sphere intersection instead of stretching legs", () => {
  const body = rig();
  const wideLeft = { ...root, position: { x: 0.35, y: 0, z: 0.35 } };
  const part: Part = {
    type: "support",
    props: {
      balance: "free",
      contacts: [
        { effector: { type: "foot", side: "right" } },
        { effector: { type: "foot", side: "left" }, end: "load", lift: 0.08 },
        { effector: { type: "foot", side: "left" }, start: "push", end: "recover", target: { type: "world", transform: wideLeft }, lift: 0.08 },
        { effector: { type: "foot", side: "left" }, start: "end", target: { type: "site", site: "soleLeft" }, lift: 0.08 },
      ],
      keys: [
        { time: "push", posture: "entered", stop: true },
        { time: "recover", posture: "entered", stop: true },
        { time: "end", posture: "entered", stop: true },
      ],
    },
  };
  const prepared = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const atPush = prepared.value.at(3.25, false);
  assert.ok(atPush.root.position.y < 0, "pelvis must lower for a wide stance");
  const maxReach = 0.375 + 0.5;
  const leftHip = Rigid.preparePoint(atPush.root)({ x: 0.125, y: 1, z: 0 });
  const rightHip = Rigid.preparePoint(atPush.root)({ x: -0.125, y: 1, z: 0 });
  const leftDist = Math.hypot(
    leftHip.x - atPush.limbs.leftLeg!.point.x,
    leftHip.y - atPush.limbs.leftLeg!.point.y,
    leftHip.z - atPush.limbs.leftLeg!.point.z,
  );
  const rightDist = Math.hypot(
    rightHip.x - atPush.limbs.rightLeg!.point.x,
    rightHip.y - atPush.limbs.rightLeg!.point.y,
    rightHip.z - atPush.limbs.rightLeg!.point.z,
  );
  assert.ok(leftDist <= maxReach + 1e-9, `leftDist=${leftDist} > ${maxReach}`);
  assert.ok(rightDist <= maxReach + 1e-9, `rightDist=${rightDist} > ${maxReach}`);
});

test("a rotating support boundary inherits interpolated orientation when no explicit key is authored there", () => {
  const body = rig();
  const forwardLeft = { ...root, position: { x: 0.125, y: 0, z: 0.25 } };
  const part: Part = {
    type: "support",
    props: {
      balance: "free",
      contacts: [
        { effector: { type: "foot", side: "right" } },
        { effector: { type: "foot", side: "left" }, end: "load", lift: 0.08 },
        { effector: { type: "foot", side: "left" }, start: "push", end: "recover", target: { type: "world", transform: forwardLeft }, lift: 0.08 },
        { effector: { type: "foot", side: "left" }, start: "end", target: { type: "site", site: "soleLeft" }, lift: 0.08 },
      ],
      keys: [
        { time: "push", posture: { joints: {}, lift: 0, pitch: 0, roll: 0, yaw: 20 }, stop: true },
        { time: "recover", posture: { joints: {}, lift: 0, pitch: 0, roll: 0, yaw: 20 }, stop: true },
        { time: "end", posture: "entered", stop: true },
      ],
    },
  };
  const prepared = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  // At load (intermediate step boundary with no authored key), orientation interpolates smoothly toward yaw 20.
  const atLoad = prepared.value.at(3, false);
  const atPush = prepared.value.at(3.25, false);
  assert.ok(Q.angle(atLoad.root.rotation, root.rotation) > 0);
  assert.ok(Q.angle(atPush.root.rotation, Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20)) < 1e-6);
});

test("standing entry with residual pelvis pitch measures authored posture keys from level heading instead of stacking pitch", () => {
  const body = rig();
  const pitchedRoot = {
    position: { x: 0, y: 0, z: 0 },
    rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(35),
  };
  const part: Part = {
    type: "support",
    props: {
      balance: "free",
      contacts: feet,
      keys: [
        { time: "load", posture: { pitch: 35, joints: { leftUpperLeg: { flexion: 35 }, rightUpperLeg: { flexion: 35 } } }, stop: true },
        { time: "end", posture: "entered", stop: true },
      ],
      ends: "standing",
    },
  };
  const entryJoints: IAutoMovieJointPose[] = [
    { bone: "leftUpperLeg", flexion: 35, abduction: 0, twist: 0 },
    { bone: "rightUpperLeg", flexion: 35, abduction: 0, twist: 0 },
  ];
  const prepared = prepareSupport(action(part), part, body, pitchedRoot, entryJoints, []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const atLoad = prepared.value.at(3, false);
  // Must stay at ~35 deg pitch from level rather than stacking to 70 deg.
  assert.ok(Q.angle(atLoad.root.rotation, pitchedRoot.rotation) < 1e-4);
});

test("single-foot balanced lift with self-referenced returning sole uses upward floor normal", () => {
  const base = rig();
  const sole = { position: { x: 0, y: -0.125, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const sites = new Map(base.sites);
  sites.set("heelLeft", { bone: "leftFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: -0.04 } } });
  sites.set("heelRight", { bone: "rightFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: -0.04 } } });
  sites.set("toeLeft", { bone: "leftFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: 0.16 } } });
  sites.set("toeRight", { bone: "rightFoot", frame: { ...sole, position: { x: 0, y: -0.125, z: 0.16 } } });
  const body: IRig = {
    ...base,
    human: true,
    sites,
    segments: {
      id: "trapper", mass: 70, centerOfMass: { x: 0, y: 1, z: 0 }, provenance: "single-foot balance test",
      segments: [
        { bone: "hips", mass: 40, neutral: root, centerOfMass: { x: 0, y: 0, z: 0 }, shapes: [],
          inertia: { x: 2, y: 1, z: 2 }, inertiaRotation: Q.identity() },
        { bone: "spine", mass: 30, neutral: root, centerOfMass: { x: 0, y: 0.25, z: 0 }, shapes: [],
          inertia: { x: 2, y: 1, z: 2 }, inertiaRotation: Q.identity() },
      ],
      joints: [],
    },
  };
  const part: Part = {
    type: "support",
    props: {
      contacts: [
        { effector: { type: "foot", side: "left" } },
        { effector: { type: "foot", side: "right" }, end: "load" },
        { effector: { type: "foot", side: "right" }, start: "recover", target: { type: "site", site: "soleRight" } },
      ],
      keys: [
        { time: "load", posture: "entered" },
        { time: "push", posture: { joints: { rightUpperLeg: { flexion: 45 }, rightLowerLeg: { flexion: 70 } } } },
        { time: "recover", posture: "entered" },
        { time: "end", posture: "entered" },
      ],
      ends: "standing",
    },
  };
  const prepared = prepareSupport(action(part), part, body, root, [], []);
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const atPush = prepared.value.at(3.25, false);
  const pushBones = body.resolve!({ skeleton: body.skeleton!.id, root: null, joints: [...atPush.joints] });
  const pushWorld = Rigid.preparePoint(atPush.root);
  // Weighted CoM of hips (40 kg) + spine (30 kg) must lie over left sole (x = 0.125).
  const hipsPos = pushWorld(pushBones[0]!.worldPosition);
  const spinePos = pushWorld({ ...pushBones[1]!.worldPosition, y: pushBones[1]!.worldPosition.y + 0.25 });
  const comX = (40 * hipsPos.x + 30 * spinePos.x) / 70;
  assert.ok(Math.abs(comX - 0.125) <= 0.02, `comX=${comX}`);
  const atRecover = prepared.value.at(4, false);
  const bones = body.resolve!({ skeleton: body.skeleton!.id, root: null, joints: [...atRecover.joints] });
  const world = Rigid.preparePoint(atRecover.root);
  assert.ok(Math.abs(world(rigSite(body, bones, "soleRight")!.position).y) <= 1e-3);
});

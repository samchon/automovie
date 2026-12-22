import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPartStanceSupport as Stance,
  IAutoMovieMotionHumanSupport as Support,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareStairs } from "../human-step-climb/prepareStairs";
import { prepareSupport } from "../human-support/prepareSupport";
import { supportExit } from "../human-support/supportExit";
import { supportSites } from "../human-support/supportSites";
import { supportSwing } from "../human-support/supportSwing";
import { planTravel } from "../human-travel/planTravel";
import { standWalker } from "../test/human-travel/standWalker";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import { registerPhaseClock } from "../performance/registerPhaseClock";
import type { IRetainedProps } from "../performance/retainedProps";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { schedulePerformance } from "../performance/schedulePerformance";
import { prepareStanceClock } from "./prepareStanceClock";
import { stanceEntry } from "./stanceEntry";

const context: Context = {
  member: () => undefined, index: () => [], untracked: () => assert.fail(),
  size: () => assert.fail(), digest: (value) => JSON.stringify(value),
  service: (_, fn, input) => fn(input),
};
const clock = registerPhaseClock({ register: (definition) => definition.execute });
const feet = [{ part: "leftFoot", kind: "bear" }, { part: "rightFoot", kind: "bear" }] as const;
const palms = [{ part: "leftHand", kind: "bear" }, { part: "rightHand", kind: "bear" }] as const;
const seat = { part: "seat", kind: "bear" } as const;
const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
// Binary fractions at metre scale, followed by clinical rotations and FK.
const rounding: number = 1e-12;

function placed(props: Stance.IProps, cut?: number): IHumanAction {
  const call: IPerformanceCall = {
    performer: "a", index: 0, ordinal: 0,
    action: {
      id: "move", at: 2, program: { type: "reference", target: "program", id: "transfer" },
      until: cut === undefined ? undefined : { type: "share", ratio: cut },
      bindings: [{ type: "human", name: "actor", performer: "a", binding: {
        operands: { terrain: { type: "stanceSupport", props } }, omitPhaseEvents: true,
        timing: { phases: [{ name: "transfer", fixed: true, length: {
          type: "operation", operation: { type: "input", name: "terrain" },
        } }] },
      } }],
    },
    program: {
      id: "transfer", outputs: ["play"], children: [[]],
      parameters: [{ name: "actor", type: "human" }],
      commands: [{ type: "compose", id: "play", input: "actor", law: {
        type: "human", timing: { type: "input" }, parts: [], policy: { decisive: "end" },
        base: { type: "input", operation: "stanceSupport", name: "terrain" },
      } }],
    },
  };
  const result = schedulePerformance(context, clock, ["a"], [call], []);
  assert.ok(result.success);
  return result.value.humans![0]!;
}

test("a transfer holds its entry bearings through set-down and retains the two clocks after a cut", () => {
  const props: Stance.IProps = {
    stances: [
      { duration: 2, contacts: [...palms, seat], bear: 1, event: "braced" },
      { duration: 4, contacts: [...palms, ...feet], bear: 1, event: "landed" },
      { duration: 2, contacts: feet, free: ["leftHand", "rightHand"], event: "standing" },
    ],
    events: [{ name: "impact", at: "bear", stance: 1 }, { name: "ready", at: "stance", stance: 2 }],
  };
  const action = placed(props);
  assert.equal(action.row.interval.end, 10);
  assert.deepEqual(action.row.events.map((e) => [e.name, e.filmSecond]), [
    ["bear0", 3], ["braced", 4], ["bear1", 5], ["impact", 5], ["landed", 8], ["standing", 10], ["ready", 10],
  ]);
  const part = action.parts[0]!;
  assert.ok(part.type === "support");
  assert.equal(supportExit(part, action.row), "standing");
  const atImpact = placed(props, 3 / 8);
  assert.deepEqual([...stanceEntry([atImpact], "a", 5)!.keys()], ["leftHand", "rightHand", "seat"]);
  assert.equal(atImpact.row.exitBase, "leaning");
  assert.deepEqual([...stanceEntry([placed(props, 1 / 2)], "a", 6)!.keys()],
    ["leftHand", "rightHand", "leftFoot", "rightFoot"]);
  const next = prepareStanceClock({ type: "stanceSupport", props: {
    enter: [
      { from: ["seat", "leftFoot"], stances: [{ contacts: feet }] },
      { from: ["seat"], stances: [{ contacts: [...palms, seat], duration: 2 }] },
      { from: [], stances: [{ contacts: feet }] },
    ],
    stances: [{ contacts: feet, duration: 4, bear: 1 }],
    events: [{ name: "first", stance: 0, at: "bear" }],
  } }, stanceEntry([atImpact], "a", 5), 5, context);
  assert.ok(next.success);
  assert.equal(next.value.anchors.first, 3);
  assert.equal(next.value.anchors.stance1, 6);
});

function rig(observe: () => void): IRig {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  const skeleton: IAutoMovieSkeleton = { id: "actor", bones: [
    bone("hips", null, 0, 1), bone("spine", "hips", 0, 0.25),
    ...(["left", "right"] as const).flatMap((side) => [
      bone(`${side}UpperLeg`, "hips", side === "left" ? 0.125 : -0.125, 0),
      bone(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.375),
      bone(`${side}Foot`, `${side}LowerLeg`, 0, -0.5),
    ]),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  // The sole runs from the heel to the toes under the ankle, so the body's centre stands over it.
  const along = { sole: 0, heel: -0.125, ball: 0, toe: 0.125 };
  return {
    skeleton, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    measures: new Map([["footBreadth", 0.1]]),
    sites: new Map((["left", "right"] as const).flatMap((side) => Object.entries(along).map(([site, z]) =>
      [site + (side === "left" ? "Left" : "Right"), { bone: `${side}Foot` as const,
        frame: { position: { x: 0, y: -0.125, z }, rotation: { x: 0, y: 0, z: 1, w: 0 } } }] as const))),
    segments: { id: "fixture", mass: 1, centerOfMass: { x: 0, y: 1, z: 0 }, provenance: "Pelvis point mass",
      segments: [{ bone: "hips", mass: 1, neutral: origin, centerOfMass: origin.position, shapes: [],
        inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: origin.rotation }], joints: [] },
    resolve(pose) {
      observe();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

test("repeated steps keep independent clearances and minimum-jerk posture across seeks", () => {
  const move = placed({ stances: [
    { duration: 1, contacts: feet, prefer: { joints: { spine: { flexion: 32 } } } },
    { duration: 3, contacts: [{ ...feet[0], step: true, lift: 0.125 }, feet[1]] },
    { duration: 3, contacts: [{ ...feet[0], step: true, lift: 0.25 }, feet[1]] },
  ] });
  const part = move.parts[0]!;
  assert.ok(part.type === "support");
  let calls: number = 0;
  const result = prepareSupport(move, part, rig(() => ++calls), origin, [], []);
  assert.ok(result.success);
  const { at, contacts, footfalls } = result.value;
  const prepared: number = calls;
  assert.deepEqual(contacts.filter((c) => c.part === "leftFoot").map((c) => [c.start, c.end]),
    [[2, 3], [5, 6], [8, 9]]);
  assert.deepEqual(footfalls.map((f) => f.filmSecond), [5, 8]);
  for (const [instant, height] of [["lift2", 0.375], ["lift1", 0.25], ["lift2", 0.375]] as const) {
    const t: number = move.row.instants.find((i) => i.name === instant)!.filmSecond;
    const state = at(t, false);
    assert.equal(state.limbs.leftLeg?.planted, false);
    assert.ok(vclose(state.limbs.leftLeg!.point, { x: 0.125, y: height, z: 0 }, rounding));
    assert.ok(state.limbs.rightLeg?.planted);
  }
  // A quarter of a rest-to-rest quintic spans 53/512 of the angle.
  assert.ok(nclose(at(2.25, false).joints.find((j) => j.bone === "spine")!.flexion!, 3.3125, rounding));
  assert.equal(calls, prepared);
});

test("a shared surface uses the measured hip spacing once and refuses missing or misaligned frames", () => {
  const left = { ...feet[0], target: "on" } as const;
  const move = placed({ on: { kind: "prop", subject: "ledge", point: "top" }, stances: [
    { duration: 3, contacts: [{ ...left, lift: 0.125 }, feet[1]] },
    { duration: 1, contacts: [left, feet[1]] },
  ] });
  const part = move.parts[0]!;
  assert.ok(part.type === "support");
  const bare: IRig = rig(() => {});
  const body: IRig = { ...bare, measures: new Map([["hipHalfWidth", 0.125], ["footBreadth", 0.1]]) };
  let reads: number = 0;
  const result = prepareSupport(move, part, body, origin, [], [], (id, site) => {
    ++reads;
    return id === "ledge" && site === "top" ? origin : undefined;
  });
  assert.ok(result.success);
  const { at, footfalls } = result.value;
  assert.equal(footfalls.length, 1);
  assert.ok(vclose(footfalls[0]!.point, { x: 0.125, y: 0, z: 0 }, rounding));
  assert.ok(at(5, false).limbs.leftLeg?.planted);
  assert.ok(!at(3, false).limbs.leftLeg?.planted);
  assert.equal(reads, 1);
  assert.ok(!prepareSupport(move, part, bare, origin, [], [], () => origin).success);
  const reverse: Frame = { ...origin, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  assert.ok(!prepareSupport(move, part, body, origin, [], [], () => reverse).success);
});

test("an uphill swing clears the higher endpoint and the ordinary swing retains its departure datum", () => {
  const to: Frame = { ...origin, position: { x: 1, y: 0.25, z: 0 } };
  const swing = supportSwing(origin, to, 2, 4, 0.5, Sampling.prepareMinimumJerk());
  const cubic = supportSwing(origin, to, 2, 4, 0.5);
  assert.ok(swing && cubic);
  assert.ok(vclose(swing(3).frame.position, { x: 0.5, y: 0.75, z: 0 }, rounding));
  assert.ok(vclose(cubic(3).frame.position, { x: 0.5, y: 0.5, z: 0 }, rounding));
  assert.ok(nclose(swing(3).velocity.y, 0, rounding));
  assert.ok(vclose(swing(2).velocity, origin.position, rounding));
  assert.ok(vclose(swing(4).velocity, origin.position, rounding));
});

test("a cut on the stairs reads the planted side and the arrival restores both feet", () => {
  const move = placed({ stances: [{ duration: 3, contacts: feet }] });
  const result = prepareStairs({ type: "stepClimb", props: { count: 1, end: "arrive", lead: "right",
    steps: { period: 1, swing: 0.5, settle: 1, clearance: 0.125, edge: 0 } } }, standWalker());
  assert.ok(result.success);
  const cut = (end: number) => stanceEntry([{ ...move, travel: result.value.travel, row: { ...move.row, interval: { start: 2, end } } }],
    "a", end);
  assert.deepEqual([...cut(2.75)!.keys()], ["leftFoot"]);
  assert.deepEqual([...cut(4)!.keys()], ["leftFoot", "rightFoot"]);
  // Three steps of half a second, each in the air for its last 0.4 seconds.
  const travel = planTravel({ stance: standWalker(), part: { type: "travel", props: {
    start: "start", end: "end", arrivalFacing: "path",
    target: { type: "world", transform: { ...origin, position: { x: 0, y: 0, z: 0.6 } } },
    steps: { lead: "left", length: 0.3, period: 0.5, swing: 0.8, lift: 0.04 },
  } } });
  assert.ok(travel.success);
  const walked = (end: number) => stanceEntry([{ ...move, travel: travel.value, row: { ...move.row, interval: { start: 2, end } } }],
    "a", end);
  assert.deepEqual([...walked(3.25)!.keys()], ["rightFoot"]);
  assert.deepEqual([...walked(3.5)!.keys()], ["leftFoot", "rightFoot"]);
});

test("a stance preserves sourced clearances and refuses conflicts at their second declaration", () => {
  const props: Stance.IProps = { stances: [{ duration: 3, contacts: [{ ...feet[0], step: true }, feet[1]] }] };
  const use = { key: "step.clearance", unit: "m", value: 0.125, overridden: true,
    source: { type: "cited", citation: "Fixture measurement" } } as const;
  const bind = (defaults: Stance["defaults"]) => prepareStanceClock({ type: "stanceSupport", props, defaults },
    stanceEntry([], "a", 0), 0, context);
  const accepted = bind([use]);
  assert.ok(accepted.success);
  assert.deepEqual(accepted.value.defaults, [use]);
  const contacts = accepted.value.support.props.contacts;
  assert.ok(contacts);
  assert.equal(contacts.at(-1)!.lift, use.value);
  const conflict = bind([use, { ...use, value: 0.25 }]);
  assert.ok(!conflict.success);
  assert.equal(conflict.errors[0]!.kind, "conflict");
  assert.deepEqual(conflict.errors[0]!.segments, ["defaults", 1]);
  assert.ok(!bind([{ ...use, unit: "s" }]).success);
  assert.ok(!bind([{ ...use, source: { type: "provisional", missing: "measurement" } }]).success);
});

test("an unsupported bearing, a collapsed duration or an alias without a landing refuses at the source", () => {
  const hold: Support.IStance = { contacts: feet, duration: 1 };
  function refuse(props: Stance.IProps, field: string | number, start: number = 0): void {
    const result = prepareStanceClock({ type: "stanceSupport", props }, stanceEntry([], "a", start), start, context);
    assert.ok(!result.success && result.value === null);
    assert.equal(result.errors[0]!.segments.at(-1), field);
  }
  for (const duration of [undefined, 0, -1, Infinity, NaN])
    refuse({ stances: [{ ...hold, duration }] }, "duration");
  refuse({ stances: [hold] }, "duration", 2 ** 53);
  for (const bear of [undefined, 0, 1, 2])
    refuse({ stances: [{ ...hold, contacts: [seat], bear }] }, "bear");
  refuse({ stances: [{ ...hold, event: "bear0" }], events: [{ name: "missing", at: "bear", stance: 0 }] }, 0);
  refuse({ stances: [{ ...hold, contacts: [{ ...feet[0], target: "on" }, feet[1]] }] }, "target");
  refuse({ stances: [{ ...hold, contacts: [{ part: "rightKnee", kind: "bear" }, feet[1]] }] }, "bear");
  refuse({ stances: [{ ...hold, contacts: [{ ...feet[0], step: true }, feet[1]] }] }, "lift");
  refuse({ stances: [{ ...hold, contacts: [{ ...feet[0], step: true, lift: 0.1 }, feet[1]], bear: 0.5 }] }, "bear");
  refuse({ stances: [hold, { ...hold, event: "stance0" }] }, "event");
});

const ledge: Frame = { position: { x: 0, y: 0.5, z: 0 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) };
const on = { kind: "prop", subject: "ledge", point: "top" } as const;
const hands = palms.map((contact) => ({ ...contact, target: "on" as const }));

function bracedRig(observe: () => void): IRig {
  const source = rig(observe);
  const skeleton: IAutoMovieSkeleton = { ...source.skeleton!, bones: [...source.skeleton!.bones] };
  const sites = new Map(source.sites);
  const down = { x: 0, y: 0, z: 1, w: 0 };
  for (const side of ["left", "right"] as const) {
    const suffix = side === "left" ? "Left" : "Right";
    const foot = `${side}Foot` as const;
    sites.set("heel" + suffix, { bone: foot, frame: {
      rotation: down, position: { x: 0, y: -0.125, z: -0.125 },
    } });
    sites.set("toe" + suffix, { bone: foot, frame: {
      rotation: down, position: { x: 0, y: -0.0625, z: 0.125 },
    } });
    skeleton.bones.push(
      { bone: `${side}UpperArm`, parent: "hips", constraint: null, rest: {
        ...Transform.identity(), translation: { x: side === "left" ? 0.25 : -0.25, y: 0.125, z: 0 },
      } },
      { bone: `${side}LowerArm`, parent: `${side}UpperArm`, constraint: null, rest: {
        ...Transform.identity(), translation: { x: 0, y: -0.25, z: 0 },
      } },
      { bone: `${side}Hand`, parent: `${side}LowerArm`, constraint: null, rest: {
        ...Transform.identity(), translation: { x: 0, y: -0.25, z: 0 },
      } },
    );
    sites.set("palm" + suffix, { bone: `${side}Hand`, frame: {
      position: { x: 0, y: -0.125, z: 0 }, rotation: down,
    } });
  }
  sites.set("seat", { bone: "hips", frame: { position: { x: 0, y: -0.5, z: 0 }, rotation: down } });
  // The measured knee is anterior to its hinge. Flexion through 90 degrees
  // brings the surface down onto the ledge while the shin extends back.
  sites.set("kneeRight", { bone: "rightLowerLeg", frame: { position: { x: 0, y: 0, z: 0.125 },
    rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) } });
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return { ...source, skeleton, sites, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    measures: new Map([["hipHalfWidth", 0.125], ["shoulderHalfWidth", 0.25], ["footBreadth", 0.1]]),
    resolve(pose) {
      observe();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

test("a cuff rotates the shoulders with the held tip while both ankles stay planted", () => {
  const source = placed({ stances: [{ duration: 4, contacts: feet }] });
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const effector = { type: "held", prop: "aid", site: "tip" } as const;
  const part = { type: "support", props: { ends: "standing", contacts: [
    { effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } },
    { effector, end: "close" },
    { effector, start: "land", lift: 0.03125, target: {
      type: "world", transform: { position: { x: 0, y: 0, z: 0.125 }, rotation: yaw(20) },
    } },
  ] } } as const;
  const move: IHumanAction = { parts: [part, { type: "gripOn", props: {
    side: "right", time: "close", target: { type: "site", entity: "aid", site: "bar" },
  } }], row: { ...source.row, instants: [
    ...source.row.instants, { name: "close", filmSecond: 3 }, { name: "land", filmSecond: 5 },
  ] } };
  const actor = bracedRig(() => {});
  const sites = new Map(actor.sites);
  sites.set("gripRight", { bone: "rightHand", frame: origin });
  const bar = { position: { x: -0.25, y: 0.625, z: 0.125 }, rotation: yaw(-90) };
  const cuff = { ...origin, position: { x: -0.25, y: 0.9375, z: 0.09375 } };
  const scale = { x: 1, y: 1, z: 1 };
  const props: IRetainedProps = {
    bearingCourses: new Map(), declarations: [{ id: "aid", points: {}, frame: origin }],
    sites: new Map([["aid", new Map([["bar", bar], ["loop", cuff], ["tip", origin]])]]),
    participants: new Map([["aid", { subject: "aid", points: {}, frame: origin, affordances: [
      { id: "bar", kind: "handle", symmetry: "round", aperture: 0.03125, length: 0.09375, extent: null,
        frame: { translation: bar.position, rotation: bar.rotation, scale } },
      { id: "loop", kind: "circular-aperture", extent: null, aperture: 0.125,
        frame: { translation: cuff.position, rotation: cuff.rotation, scale } },
    ] }]]),
  };
  const track = prepareSupport(move, part, { ...actor, human: true, sites }, origin, [], [], undefined, props);
  assert.ok(track.success, JSON.stringify(track.success ? [] : track.errors));
  const course = props.bearingCourses!.get(move.row)!;
  const entry = track.value.at(2, false);
  for (const t of [5, 4, 3, 6, 4]) {
    const sample = track.value.at(t, false);
    assert.ok(vclose(sample.limbs.leftLeg!.point, entry.limbs.leftLeg!.point, rounding));
    assert.ok(vclose(sample.limbs.rightLeg!.point, entry.limbs.rightLeg!.point, rounding));
    assert.ok(vclose(sample.root.rotation, course.at(t).rotation, rounding));
  }
  assert.ok(nclose(track.value.at(4, false).angularVelocity.y, 15 * Q.DEG2RAD, rounding));
  assert.ok(nclose(course.at(4).position.y, 0.03125, rounding));
  assert.ok(nclose(course.handle!.position.z, 0.15625, rounding));
  // An open handle has no cuff forcing the elbow. Its horizontal
  // station still advances and turns before the feet leave.
  const aid = props.participants!.get("aid")!;
  const plain = { ...props, bearingCourses: new Map(), participants: new Map([["aid", {
    ...aid, affordances: aid.affordances!.slice(0, 1),
  }]]) };
  const walking = prepareSupport(move, part, { ...actor, human: true, sites }, origin, [], [], undefined, plain);
  assert.ok(walking.success);
  assert.ok(vclose(walking.value.at(5, false).root.position, { x: 0, y: walking.value.at(5, false).root.position.y,
    z: 0.125 }, rounding));
  assert.ok(vclose(walking.value.at(5, false).root.rotation, yaw(20), rounding));
});

test("a stretch holds the palm against a body site without adding an external support", () => {
  const source = placed({ stances: [{ duration: 4, contacts: feet }] });
  const part = { type: "support", props: { ends: "standing", contacts: [
    { effector: { type: "foot", side: "left", point: "ball" } },
    { effector: { type: "foot", side: "right", point: "ball" } },
  ], selfContacts: [{
    effector: { type: "hand", side: "right" }, on: { type: "site", site: "hip" },
    start: "hold", end: "release",
  }], keys: [{ time: "hold", posture: "entered" }, { time: "release", posture: "entered" },
    { time: "end", posture: "entered" }] } } as const;
  const move: IHumanAction = { parts: [part], row: { ...source.row, instants: [
    ...source.row.instants, { name: "hold", filmSecond: 3 }, { name: "release", filmSecond: 5 },
  ] } };
  const body = bracedRig(() => {});
  const sites = new Map(body.sites);
  sites.set("hip", { bone: "hips", frame: { ...origin, position: { x: -0.25, y: -0.375, z: 0.125 } } });
  const rig = { ...body, sites };
  const track = prepareSupport(move, part, rig, origin, [], []);
  assert.ok(track.success, JSON.stringify(track.success ? [] : track.errors));
  assert.equal(track.value.contacts.filter((c) => !c.counterpart).length, 2);
  assert.ok(track.value.contacts.some((c) => c.counterpart === "a" && c.part === "rightHand"));
  for (const t of [3, 4, 5]) {
    const sample = track.value.at(t, false);
    const pose = rig.resolve!({ skeleton: "actor", root: null, joints: [...sample.joints] });
    assert.ok(vclose(rigSite(rig, pose, "palmRight")!.position, rigSite(rig, pose, "hip")!.position,
      Film.FILM_REFINEMENT));
  }
});

test("a hand-braced transfer fits the swing apex without an authored posture there", () => {
  const source = placed({ stances: [{ duration: 4, contacts: feet }] });
  const part = { type: "support", props: { ends: "leaning", contacts: [
    { effector: { type: "foot", side: "left", point: "ball" }, end: "leave" },
    { effector: { type: "foot", side: "left", point: "ball" }, start: "land", lift: 0.0625 },
    { effector: { type: "foot", side: "right", point: "ball" } },
    { effector: { type: "hand", side: "right" }, start: "leave", target: {
      type: "world", transform: { ...origin, position: { x: -0.25, y: 0.5, z: 0 } },
    } },
  ], keys: [{ time: "end", posture: "entered" }] } } as const;
  const move: IHumanAction = { parts: [part], row: { ...source.row, instants: [
    ...source.row.instants, { name: "leave", filmSecond: 3 }, { name: "land", filmSecond: 5 },
  ] } };
  let calls: number = 0;
  const body = bracedRig(() => ++calls);
  const track = prepareSupport(move, part, body, origin, [], []);
  assert.ok(track.success, JSON.stringify({ calls, errors: track.success ? [] : track.errors }));
  const count: number = calls;
  const pose = bracedRig(() => {});
  for (const t of [5, 4, 3, 4]) {
    const sample = track.value.at(t, false);
    assert.equal(calls, count);
    const bones = pose.resolve!({ skeleton: "actor", root: null, joints: [...sample.joints] });
    const world = Rigid.prepareCompose(sample.root);
    assert.ok(nclose(world(rigSite(pose, bones, "ballLeft")!).position.y, t === 4 ? 0.0625 : 0, Film.FILM_REFINEMENT));
    assert.ok(vclose(world(rigSite(pose, bones, "palmRight")!).position,
      { x: -0.25, y: 0.5, z: 0 }, Film.FILM_REFINEMENT));
  }
});

test("returning to the entered posture places the whole foot back at its entry after a heel support", () => {
  const source = placed({ stances: [{ duration: 4, contacts: feet }] });
  const part = { type: "support", props: { ends: "standing", contacts: [
    { effector: { type: "foot", side: "left", point: "heel" }, end: "leave" },
    { effector: { type: "foot", side: "left", point: "ball" }, start: "land", lift: 0.0625 },
    { effector: { type: "foot", side: "right", point: "ball" } },
    { effector: { type: "hand", side: "right" }, start: "leave", end: "land", target: {
      type: "world", transform: { ...origin, position: { x: -0.25, y: 0.5, z: 0 } },
    } },
  ], keys: [{ time: "end", posture: "entered" }] } } as const;
  const move: IHumanAction = { parts: [part], row: { ...source.row, instants: [
    ...source.row.instants, { name: "leave", filmSecond: 3 }, { name: "land", filmSecond: 5 },
  ] } };
  const body = bracedRig(() => {});
  const track = prepareSupport(move, part, body, origin, [], []);
  assert.ok(track.success, JSON.stringify(track.success ? [] : track.errors));
  const foot = track.value.footfalls.find((f) => f.foot === "leftFoot")!;
  assert.ok(vclose(foot.point, { x: 0.125, y: 0, z: 0 }, rounding));
  assert.ok(vclose(track.value.at(6, true).root.position, origin.position, rounding));
});

test("a scramble bears on the measured knee after the same foot leaves and refuses absent or misplaced skin", () => {
  const knee = { part: "rightKnee", kind: "bear", target: "on" } as const;
  const support = [feet[0], ...hands];
  const move = placed({ on, stances: [
    { duration: 1, contacts: [...feet, ...hands] },
    { duration: 1, contacts: support, free: ["rightFoot"] },
    { duration: 1, contacts: [...support, knee], prefer: { joints: { rightLowerLeg: { flexion: 90 } } } },
    { duration: 1, contacts: [...support, knee], prefer: { joints: { rightLowerLeg: { flexion: 90 } } } },
    { duration: 1, contacts: support, free: ["rightKnee"] },
  ] });
  const part = move.parts[0]!;
  assert.ok(part.type === "support");
  const demanded = supportSites(move);
  assert.ok(["kneeRight", "heelLeft", "toeRight"].every((site) => demanded.includes(site)));
  assert.ok(!demanded.includes("kneeLeft"));
  let reads = 0, calls = 0;
  const body = bracedRig(() => ++calls);
  const track = prepareSupport(move, part, body, origin, [], [], () => { ++reads; return ledge; });
  assert.ok(track.success);
  assert.equal(reads, 1);
  const contact = track.value.contacts.find((c) => c.region === "kneeRight")!;
  assert.equal(contact.part, "rightLowerLeg");
  assert.equal(contact.kind, "bear");
  assert.equal(contact.start, 5);
  assert.equal(contact.end, 6);
  assert.ok(track.value.contacts.find((c) => c.part === "rightFoot")!.end < contact.start);
  const prepared = calls;
  const samples = [6, 5.25, 5, 5.25, 5.75].map((t) => track.value.at(t, true));
  assert.equal(calls, prepared);
  for (const sample of samples) {
    const bones = body.resolve!({ skeleton: "actor", root: null, joints: [...sample.joints] });
    const skin = Rigid.prepareCompose(sample.root)(rigSite(body, bones, "kneeRight")!);
    assert.ok(vclose(skin.position, { x: -0.125, y: 0.5, z: 0 }, Film.FILM_REFINEMENT));
    assert.ok(vclose(Q.rotateVector(skin.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }, rounding));
  }
  for (const name of ["kneeRight", "heelLeft", "toeRight"]) {
    const sites = new Map(body.sites);
    sites.delete(name);
    const result = prepareSupport(move, part, { ...body, sites }, origin, [], [], () => ledge);
    assert.ok(!result.success && result.value === null);
    assert.equal(result.errors[0]!.kind, "reference");
  }
  const sites = new Map(body.sites);
  sites.set("kneeRight", { ...sites.get("kneeRight")!, bone: "rightFoot" });
  assert.ok(!prepareSupport(move, part, { ...body, sites }, origin, [], [], () => ledge).success);
});

test("five measured stations coincide at slide-off and a cut retains the incoming seat and palms", () => {
  const seated = [...hands, { ...seat, target: "on" as const }];
  const move = placed({ on, ends: { kind: "standing" }, stances: [
    { duration: 1, contacts: [...seated, ...feet] },
    { duration: 1, contacts: seated },
    { duration: 2, bear: 1, contacts: [...hands, ...feet] },
    { duration: 1, contacts: feet },
  ] });
  const part = move.parts[0]!;
  assert.ok(part.type === "support");
  let calls = 0;
  const body = bracedRig(() => ++calls);
  const result = prepareSupport(move, part, body, origin, [], [], () => ledge);
  assert.ok(result.success);
  const track = result.value;
  assert.equal(track.contacts.filter((c) => c.start <= 5 && c.end >= 5).length, 5);
  assert.deepEqual(track.footfalls.map((f) => [f.foot, f.filmSecond]), [["leftFoot", 5], ["rightFoot", 5]]);
  const prepared = calls;
  const before = track.at(5, true), after = track.at(5, false);
  assert.deepEqual(before.joints, after.joints);
  assert.equal(calls, prepared);
  const bones = body.resolve!({ skeleton: "actor", root: null, joints: [...before.joints] });
  const world = Rigid.prepareCompose(before.root);
  for (const [site, x, y] of [["palmLeft", 0.25, 0.5], ["palmRight", -0.25, 0.5],
    ["seat", 0, 0.5], ["ballLeft", 0.125, 0], ["ballRight", -0.125, 0]] as const)
    assert.ok(vclose(world(rigSite(body, bones, site)!).position, { x, y, z: 0 }, rounding));
  const cut = { ...move, row: { ...move.row, interval: { start: 2, end: 5 } } };
  assert.deepEqual([...stanceEntry([cut], "a", 5)!.keys()], ["leftHand", "rightHand", "seat"]);
  const clipped = prepareSupport(cut, part, body, origin, [], [], () => ledge);
  assert.ok(clipped.success && clipped.value.contacts.every((c) => c.end <= 5));
  const missing = prepareSupport(move, part, { ...body, segments: undefined }, origin, [], [], () => ledge);
  assert.ok(!missing.success && missing.errors[0]!.kind === "reference");
  // The raised toes supply no support ahead of the ball at entry.
  const load = { x: 0, y: 0, z: 0.0625 };
  const segments = { ...body.segments!, centerOfMass: { ...load, y: 1 },
    segments: body.segments!.segments.map((segment) => ({ ...segment, centerOfMass: load })) };
  const outside = prepareSupport(move, part, { ...body, segments }, origin, [], [], () => ledge);
  assert.ok(!outside.success && outside.errors[0]!.kind === "balance");
});

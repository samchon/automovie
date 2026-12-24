import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRomTolerance as ROM_TOLERANCE,
  AutoMovieGeometryTransform as T,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieSkeleton,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalProfile as Profile,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionFailure } from "../motion/motionFailure";
import { carrierGeometry } from "../performance/carrierGeometry";
import type { IPlacedTrack } from "../performance/IPlacedTrack";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import { retainedMotion } from "../performance/retainedMotion";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { entityVerdicts } from "./entityVerdicts";
import { humanSignature } from "./humanSignature";
import { installAudit } from "./installAudit";
import { planBearings } from "./planBearings";

const interval = { start: 0, end: 1 };
const rate = { numerator: 2, denominator: 1 };
const origin = { x: 0, y: 0, z: 0 };
const frame = { position: origin, rotation: Q.identity() };
const shape = { id: "marker", transform: frame, material: "skin", kind: "sphere" as const, radius: 0.125 };
const profile: Profile = {
  id: "test", mass: 1, centerOfMass: { ...origin, y: 1 }, provenance: "Single point mass fixture",
  segments: [{ bone: "hips", neutral: frame, mass: 1, centerOfMass: origin, shapes: [shape],
    inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: frame.rotation }],
  joints: [], materials: [{ id: "skin", friction: 0, restitution: 0, compliance: 0, damping: 0 }],
};
const action: Reader.IAction = {
  performer: "a", action: "stand", interval, program: "dance", entry: 0, entryBase: "standing",
  exitBase: "standing", role: null, overlay: null, defaults: [], variations: [], instants: [], events: [],
  requested: undefined, decisive: null, occurrence: { root: "dance", path: ["stand"], iterations: [] },
};
const feet: Reader.IContact[] = (["leftFoot", "rightFoot"] as const).map((part, i) => ({
  part, kind: "plant", start: 0, end: 1, support: { kind: "ground", point: { ...origin, x: i ? 1 : -1 } },
  socket: { type: "point", point: origin }, performer: "a", action: "stand", counterpart: null,
}));
function joint(name: string, x: number, y = 0, angle = 0): Reader.IFrame {
  return { type: "joint", performer: "a", path: [name],
    world: T.of({ x, y, z: 0 }, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(angle)) };
}
function person(x = 0, excess = 0): Reader.ISubject {
  return {
    id: "a", placement: null, root: frame, clinical: null, bones: null, polygon: null,
    motion: { expression: null, pose: { skeleton: "test", root: null, joints: [
      { bone: "leftLowerLeg", flexion: -excess, abduction: null, twist: null },
    ] } },
    frames: [joint("hips", x, 1), joint("leftFoot", -1), joint("rightFoot", 1)],
    velocity: origin, angularVelocity: origin, travel: [], layers: [], limbs: [], bindings: [], surfaces: [], coverage: null,
  };
}
function take(
  at: (t: number) => Reader.ISubject,
  contacts: Reader.IContact[] = feet,
  actions: Reader.IAction[] = [action],
  airborne: Reader["interval"][] = [],
  skeleton?: IAutoMovieSkeleton,
): Reader {
  return preparePerformanceReader({
    actions, events: [], cues: [], contacts, simulations: [], interactions: [], custody: [],
  }, interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [at(filmSecond)], shapes: [], effects: [], flights: [], inHand: [], groupContacts: [],
  } }), undefined, { declarations: [{ id: "glass",
    points: { rim: { point: origin, normal: { ...origin, y: -1 } } }, frame: { ...frame, position: { ...origin, y: 1 } } }],
    sites: new Map() }, undefined, new Map([["a", { human: true, hipHeight: 1, stature: 2, airborne, skeleton,
      parents: new Map(), sites: new Map(), profile }]]));
}
function audit(reader: Reader) {
  return installAudit({ prepare: () => ({ success: true, value: reader }) });
}

test("waiting seated preserves the seat and both feet only through the next base start", () => {
  const sitting: Reader.IAction = { ...action, exitBase: "seated", interval: { start: 0, end: 0.5 } };
  const next: Reader.IAction = { ...action, action: "rise", entryBase: "seated", interval: { start: 0.75, end: 1 } };
  const contacts: Reader.IContact[] = feet.map((c) => ({ ...c, end: 0.5 }));
  contacts.push({ performer: "a", action: "stand", start: 0.25, end: 0.5, part: "seat",
    kind: "seat", counterpart: null, support: { kind: "ground", frame } });
  const read = planBearings(take(() => person(), contacts, [sitting, next]), [0, 0.5, 0.625, 0.75, 1]).tracks.get("a")!;
  assert.deepEqual(read(0.625), contacts);
  assert.deepEqual(read(1), []);
  assert.ok(contacts.every((c) => c.end === 0.5));
});

test("waiting kneeling preserves ground knee and foot bearings through the end of the film", () => {
  const kneeling: Reader.IAction = { ...action, exitBase: "kneeling", interval: { start: 0, end: 0.5 } };
  const contacts: Reader.IContact[] = [
    ...feet.map((c) => ({ ...c, end: 0.5 })),
    { performer: "a", action: "stand", start: 0.25, end: 0.5, part: "leftLowerLeg", region: "kneeLeft",
      kind: "bear", counterpart: null, support: { kind: "ground", height: 0 } },
  ];
  const read = planBearings(take(() => person(), contacts, [kneeling]), [0, 0.5, 0.75, 1]).tracks.get("a")!;
  assert.deepEqual(read(0.75), contacts);
  assert.deepEqual(read(1), contacts);
  assert.ok(contacts.every((c) => c.end === 0.5));
});

test("a carried performer skips free-foot floor skate while borne by a partner", () => {
  const carry: Reader.IAction = { ...action, performer: "b", action: "carry", exitBase: "standing" };
  const partnerContacts: Reader.IContact[] = [
    ...feet,
    { performer: "b", action: "carry", start: 0, end: 1, part: "chest", region: "abdomen",
      kind: "bear", counterpart: "a", support: { kind: "person", subject: "a", type: "region", region: "sternum" } },
  ];
  const partnerReader = preparePerformanceReader({
    actions: [action, carry], events: [], cues: [], contacts: partnerContacts,
    simulations: [], interactions: [], custody: [],
  }, interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond,
    performers: [
      { ...person(), frames: [joint("hips", 0, 1), joint("leftFoot", -1), joint("rightFoot", 1),
        { type: "site", performer: "a", path: ["sternum"], world: T.of({ x: 0, y: 1.2, z: 0.2 }, Q.identity()) }] },
      { ...person(), id: "b", frames: [joint("hips", 0, 1.3 + 0.1 * filmSecond),
        joint("leftFoot", -0.2, 0.4 + 0.1 * filmSecond), joint("rightFoot", 0.2, 0.4 + 0.1 * filmSecond),
        { type: "site", performer: "b", path: ["abdomen"], world: T.of({ x: 0, y: 1.2, z: 0.2 }, Q.identity()) }] },
    ],
    shapes: [], effects: [], flights: [], inHand: [], groupContacts: [],
  } }), undefined, undefined, undefined, new Map([
    ["a", { human: true, hipHeight: 1, stature: 2, parents: new Map(), sites: new Map(), profile }],
    ["b", { human: true, hipHeight: 1, stature: 2, parents: new Map(), sites: new Map(), profile }],
  ]));
  const result = audit(partnerReader).humanVerdicts(partnerReader, rate);
  assert.ok(result.success);
  assert.ok(!(result.value.errors ?? []).some((e) => e.path === "b" && e.axis === "skate"));
});

const displayedYaw = Q.prepareAxisAngle({ ...origin, y: 1 });
const displayedSkeleton: IAutoMovieSkeleton = { id: "test", bones: [
  { bone: "hips", parent: null, rest: T.identity(), constraint: null },
  { bone: "leftFoot", parent: "hips", rest: T.identity(), constraint: null },
  { bone: "rightFoot", parent: "hips", rest: T.identity(), constraint: null },
  { bone: "leftLowerLeg", parent: "hips", rest: T.of(origin, displayedYaw(27)), constraint: null },
] };

function displayedBones(flexion = 0, dy = 0): Motion.IDisplayedBone[] {
  const parent = displayedYaw(63);
  const turn = Joint.prepareJointToQuaternionOnBasis(
    AutoMovieGeometryHumanoidJointAxes.leftLowerLeg ?? AutoMovieGeometryDefaultJointAxes,
    AutoMovieHumanoidRestFrame.leftLowerLeg,
  )({ flexion, abduction: null, twist: null });
  return [
    { bone: "leftLowerLeg", position: origin, rotation: Q.multiply(parent, Q.multiply(displayedYaw(27), turn)) },
    { bone: "leftFoot", position: { ...origin, x: -1, y: dy }, rotation: parent },
    { bone: "rightFoot", position: { ...origin, x: 1, y: dy }, rotation: parent },
    { bone: "hips", position: { ...origin, y: shape.radius + dy }, rotation: parent },
  ];
}

test("displayed parents and rest frames determine range, solids and loaded statics on a single grid", () => {
  const reader = take(() => person(2, 30), feet.map((c) => ({ ...c, load: 0.5 })), [action], [], displayedSkeleton);
  const motion = audit(reader);
  const times: number[] = [];
  const clean = motion.humanVerdicts(reader, rate, undefined, { read(time) {
    times.push(time);
    return [{ subject: "a", bones: displayedBones(12) }];
  } });
  assert.ok(clean.success && clean.value.clean, JSON.stringify(clean));
  assert.deepEqual(times, [0, 0.5, 1]);
  const shifted = motion.humanVerdicts(reader, rate, interval, {
    read: () => [{ subject: "a", bones: displayedBones(-5, -0.02) }],
  });
  assert.ok(shifted.success && !shifted.value.clean);
  const knee = shifted.value.findings.find((f) => f.check === "range");
  const floor = shifted.value.findings.find((f) => f.check === "floor");
  assert.ok(knee && Math.abs(knee.value - 5) < 1e-12);
  assert.ok(floor && Math.abs(floor.value - 0.02) < 1e-12);
});

test("missing, repeated or invalid displayed evidence never falls back to a live joint", () => {
  const reader = take(() => person(), feet, [action], [], displayedSkeleton);
  const bones = displayedBones();
  const one = { subject: "a", bones };
  for (const cast of [
    [], [one, one], [{ ...one, subject: "other" }],
    [{ ...one, bones: bones.slice(1) }], [{ ...one, bones: [...bones, bones[0]!] }],
    [{ ...one, bones: [{ ...bones[0]!, rotation: { ...origin, w: 0 } }, ...bones.slice(1)] }],
    [{ ...one, bones: [{ ...bones[0]!, position: { ...origin, x: NaN } }, ...bones.slice(1)] }],
  ]) {
    const result = audit(reader).humanVerdicts(reader, rate, interval, { read: () => cast });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.segments[0], "display");
  }
  const missing = take(() => person());
  assert.ok(!audit(missing).humanVerdicts(missing, rate, interval, { read: () => [one] }).success);
  const constrained = take(() => person(), feet, [action], [], {
    ...displayedSkeleton, bones: displayedSkeleton.bones.map((b) => ({ ...b, parent: null })),
  });
  assert.ok(!audit(constrained).humanVerdicts(constrained, rate, interval, { read: () => [one] }).success);
});

test("continuity refinement reads the decoded cast once per distinct midpoint", () => {
  const reader = take(() => person(), feet, [action], [], displayedSkeleton);
  const motion = audit(reader);
  const reads = new Set<number>();
  const result = motion.humanVerdicts(reader, rate, interval, { read(time) {
    assert.ok(!reads.has(time));
    reads.add(time);
    return [{ subject: "a", bones: displayedBones(0, time === 1 ? -0.25 : 0) }];
  } });
  assert.ok(result.success && result.value.findings.some((finding) => finding.check === "jump"));
  assert.ok(reads.has(0.75));
  const missing = motion.humanVerdicts(reader, rate, interval, { read: (time) => time === 0.75
    ? [] : [{ subject: "a", bones: displayedBones(0, time === 1 ? -0.25 : 0) }] });
  assert.ok(!missing.success && missing.errors[0]!.value === 0.75);
});

test("one performer retains a measured support check and an unresolved contact cannot pass", () => {
  const still = take(() => person());
  const result = audit(still).check(still, rate);
  assert.ok(result.success);
  assert.deepEqual(result.value.map((c) => c.condition), [["human-balance", "a"]]);
  assert.equal(result.value[0]?.verdict.type, "sampled");
  assert.deepEqual(result.value[0]?.samples, [0, 0.5, 1]);
  const report = audit(still).humanVerdicts(still, rate);
  assert.ok(report.success && report.value.clean, JSON.stringify(report));
  const falling = take(() => person(2));
  const unbalanced = audit(falling).check(falling, rate);
  assert.ok(unbalanced.success && unbalanced.value[0]?.verdict.type === "violation");
  const unknown = take(() => person(), []);
  const unresolved = audit(unknown).check(unknown, rate);
  assert.ok(unresolved.success && unresolved.value[0]?.verdict.type === "undecided");
  const missing = audit(unknown).humanVerdicts(unknown, rate);
  assert.ok(missing.success && !missing.value.clean && missing.value.errors?.some((e) => e.axis === "balance"));
});

test("synchronized rests keep the measured feet before, between and after independent actions", () => {
  const spans = [{ start: 0.125, end: 0.375 }, { start: 0.625, end: 0.875 }];
  const actions = spans.map((interval, i) => ({ ...action, action: "stand" + i, interval, entry: interval.start }));
  const contacts = actions.flatMap((row) => feet.map((c) => ({ ...c, action: row.action, ...row.interval })));
  const still = take(() => person(), contacts, actions);
  const result = audit(still).check(still, rate);
  assert.ok(result.success && result.value[0]?.verdict.type === "sampled", JSON.stringify(result));
  assert.ok(result.value[0].samples.includes(0.5));
  const gap = take(() => person(), contacts.slice(0, 2), actions);
  const missing = audit(gap).check(gap, rate);
  assert.ok(missing.success && missing.value[0]?.verdict.type === "undecided");
});

test("a planted foot sliding on the ground breaches its action even if the mass stays still", () => {
  const reader = take((t) => ({ ...person(), frames: [joint("hips", 0, 1), joint("leftFoot", -1 + t / 10),
    joint("rightFoot", 1)] }));
  const result = audit(reader).humanVerdicts(reader, rate);
  assert.ok(result.success && !result.value.clean);
  const slip = result.value.findings.find((f) => f.check === "slip");
  assert.equal(slip?.act, "stand");
  assert.equal(slip?.instance, 1);
  assert.ok(Math.abs(slip!.value - 0.1) < 1e-12);
  const loose = result.value.findings.find((f) => f.check === "loose");
  assert.ok(loose && Math.abs(loose.value - 0.1) < 1e-12 && loose.limit === 0.05);
  assert.ok(!result.value.errors?.some((e) => e.axis === "loose" || e.axis === "speed"));
});

test("an adjacent event preserves real slip without amplifying a rounded foot position", () => {
  const next = 0.5 + Number.EPSILON / 2;
  const instant = { name: "beat", filmSecond: next };
  for (const distance of [Number.EPSILON, 1e-6]) {
    const reader = take((t) => ({ ...person(), frames: [joint("hips", 0, 1),
      joint("leftFoot", t === next ? -1 + distance : -1), joint("rightFoot", 1)] }),
      feet, [{ ...action, instants: [instant] }]);
    const result = audit(reader).humanVerdicts(reader, rate);
    assert.ok(result.success);
    const loose = result.value.findings.find((f) => f.check === "loose");
    assert.equal(!!loose, distance > Number.EPSILON);
    if (loose) assert.equal(loose.time, next);
  }
});

test("a rounded mass observation at an adjacent event uses the same support secant", () => {
  const next = 0.5 + Number.EPSILON / 2;
  // The mass is one metre up and 5 cm inside the right foot, with neighbours half a
  // second away. A jump d turns it back by 8 d and presses 8 d / g beyond d itself.
  const falling = 0.05 / (1 + 8 / 9.80665);
  for (const distance of [Number.EPSILON, 1e-6, falling * 0.99, falling * 1.01]) {
    const reader = take((t) => person(0.95 + (t === next ? distance : 0)), feet,
      [{ ...action, instants: [{ name: "beat", filmSecond: next }] }]);
    const result = audit(reader).humanVerdicts(reader, rate);
    assert.ok(result.success);
    const balance = result.value.findings.find((f) => f.check === "balance");
    assert.equal(!!balance, distance > falling, JSON.stringify(balance));
    if (balance) assert.equal(balance.time, next);
  }
});

test("only an unplanted sole sliding inside the bearing band skates", () => {
  for (const y of [0.005, 0.02]) {
    const reader = take((t) => {
      const x = -1 + t / 10;
      return { ...person(), frames: [joint("hips", 0, 1), joint("leftFoot", x, y), joint("rightFoot", 1),
        ...["heelLeft", "ballLeft", "toeLeft"].map((name): Reader.IFrame => ({
          type: "site", performer: "a", path: [name], world: T.of({ x, y, z: 0 }, Q.identity()),
        }))] };
    }, [feet[1]!]);
    const result = audit(reader).humanVerdicts(reader, rate);
    assert.ok(result.success && !result.value.errors?.some((e) => e.axis === "skate"));
    const skate = result.value.findings.find((f) => f.check === "skate");
    if (y === 0.005) assert.ok(skate && Math.abs(skate.value - 0.1) < 1e-12);
    else assert.equal(skate, undefined);
  }
});

test("an instantaneous exchange samples the incoming capture point on the departing foot", () => {
  const reader = take(() => person(), [{ ...feet[0]!, end: 0.5 }, { ...feet[1]!, start: 0.5 }]);
  const result = audit(reader).check(reader, rate);
  assert.ok(result.success);
  assert.equal(result.value[0]!.verdict.type, "sampled");
  assert.deepEqual(result.value[0]!.samples, [0.5]);
});

test("raw maximum preserves sub-tolerance evidence and the report grades ROM independently of display", () => {
  const reader = take((t) => person(0, t < 0.5 ? 0.005 : 0.125), feet, [
    { ...action, interval: { start: 0, end: 0.5 } },
    { ...action, entry: 0.5, interval: { start: 0.5, end: 1 } },
  ]);
  const motion = audit(reader);
  const raw = motion.rangePeak(reader, "a", { rate, interval: { start: 0, end: 0.25 } });
  assert.ok(raw.success && Math.abs(raw.value.value - 0.005) < 1e-12);
  const early = motion.humanVerdicts(reader, rate, { start: 0, end: 0.25 });
  assert.ok(early.success && !early.value.findings.some((row) => row.check === "range"));
  const report = motion.humanVerdicts(reader, rate);
  assert.ok(report.success);
  const excess = report.value.findings.find((row) => row.check === "range");
  assert.equal(excess?.instance, 2);
  assert.equal(excess?.time, 0.5);
  assert.equal(excess?.limit, ROM_TOLERANCE);
  assert.ok(!motion.humanVerdicts(reader, rate, { start: -1, end: 1 }).success);
});

test("smooth travel resolves on subdivision while a terminal snap retains both witnesses", () => {
  const smooth = take((t) => person(t / 8));
  const motion = audit(smooth);
  assert.deepEqual(motion.continuity(smooth, "a", interval, rate).value, []);
  const jump = take((t) => ({ ...person(), frames: [joint("head", t === 1 ? 0.2 : 0, 1, t === 1 ? 30 : 0)] }));
  const result = motion.continuity(jump, "a", interval, rate);
  assert.ok(result.success);
  assert.deepEqual(result.value.map((f) => [f.check, f.time]), [["jump", 1], ["turn", 1]]);
  assert.ok(!motion.continuity(jump, "missing", interval, rate).success);
  assert.ok(!motion.continuity(take((t) => t === 1 ? { ...person(), frames: [] } : person()),
    "a", interval, rate).success);
});

test("signed separation, an off-grid rigid hit and a missing segment remain distinct", () => {
  const reader = take((t) => person(t === 0.375 ? 0 : 1));
  const motion = audit(reader);
  const probe = { subject: "a", bones: ["hips"], prop: "glass", shape } as const;
  const signed = motion.rigidGap(reader, { ...probe, instant: { filmSecond: 0 } });
  assert.ok(signed.success && Math.abs(signed.value - 0.75) < 1e-12);
  const sampled = motion.penetration(reader, { ...probe, interval, rate, instants: [0.375, 0.375] });
  assert.ok(sampled.success && Math.abs(sampled.value.rigid - 0.25) < 1e-12);
  for (const invalid of [NaN, -Infinity, Infinity]) {
    const bad = motion.penetration(reader, { ...probe, interval, rate, instants: [0.25, invalid] });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors[0]!.segments, ["instants", 1]);
  }
  assert.ok(!motion.rigidGap(reader, { ...probe, bones: ["rightHand"], instant: { filmSecond: 0 } }).success);
});

test("relative measurements retain the earliest peak on the opening-relative frame grid", () => {
  const reader = take((t) => person(t));
  const motion = audit(reader);
  const at = { interval: { start: 0.125, end: 1 }, rate };
  const first = { type: "joint", performer: "a", path: ["hips"] } as const;
  const second = { type: "root", entity: "glass" } as const;
  const result = motion.compareFrames(reader, { first, second, at, measure: "drift" });
  assert.ok(result.success && result.value.filmSecond === 0.625 && Math.abs(result.value.value - 0.5) < 1e-12);
  const angle = motion.compareFrames(reader, { first, second: { type: "world", transform: {
    ...frame, rotation: Q.prepareAxisAngle({ ...origin, x: 1 })(30),
  } }, at, measure: "tilt" });
  assert.ok(angle.success && angle.value.filmSecond === 0.125 && Math.abs(angle.value.value - 30) < 1e-12);
});

test("signature readings use the sagittal heading and distinguish a folded limb from a straight one", () => {
  const pose = humanSignature({ ...person(), frames: [
    joint("leftUpperArm", 1, 2), joint("rightUpperArm", 1, 2), joint("leftUpperLeg", 0, 1),
    joint("rightUpperLeg", 0, 1), joint("leftLowerLeg", 0, 0.5), joint("leftFoot", 1, 0.5), joint("head", 0, 2, 20),
  ] });
  assert.ok(Math.abs(pose.trunk(90)! - 45) < 1e-12);
  assert.ok(Math.abs(pose.trunk(270)! + 45) < 1e-12);
  assert.ok(Math.abs(pose.flexion("leftUpperLeg", "leftLowerLeg", "leftFoot")! - 90) < 1e-12);
  assert.ok(Math.abs(pose.pitch()! - 20) < 1e-12);
  assert.equal(pose.sockets("Left"), null);
});

test("inspection keeps pair identities, clock offsets, grouped timing faults and exclusions", () => {
  const motion = audit(take(() => person()));
  const performers = ["a", "b"].map((subject) => ({ subject, path: "cast." + subject, airborne: false }));
  const row: Human.IFinding = { check: "partner", subject: "a+b", act: "stand", instance: 1, time: 1.25,
    value: 0.03, limit: 0.01, where: "chest" };
  const fault = { ...row, check: "timing", subject: "a", where: "late" };
  const packet = motion.humanInspection({ clean: false, findings: [row, fault, { ...fault, where: "early" },
    { ...row, value: 0.02, time: 1 }] }, performers, 1);
  assert.ok(packet.success);
  assert.equal(packet.value.coverage.length, 33);
  assert.deepEqual(packet.value.findings[0]?.paths, ["cast.a", "cast.b"]);
  assert.equal(packet.value.findings[0]?.witness.time?.filmTime, 0.25);
  assert.equal(packet.value.findings[1]?.witness.rank, 2);
  assert.equal(packet.value.findings[1]?.witness.time, undefined);
  assert.match(packet.value.findings[1]!.message, /late.*early/);
  const swim = motion.humanInspection({ clean: true, findings: [] }, [{ ...performers[0]!, airborne: true }]);
  assert.ok(swim.success && swim.value.coverage.filter((c) => !c.success && c.type === "excluded").length === 9);
  assert.ok(!motion.humanInspection({ clean: false, findings: [row] }, performers.slice(0, 1)).success);
});

test("terminal entrants, owner-local shape ids and changing geometry are sampled at their actual poses", () => {
  function solid(entryId: string, x: number, radius: number): Shape {
    return { entryId, id: "same", partId: "part", anchored: false, material: null,
      frame: { ...frame, position: { ...origin, x } }, geometry: { kind: "sphere", radius },
      bounds: { min: { x: x - radius, y: -radius, z: -radius }, max: { x: x + radius, y: radius, z: radius } } };
  }
  for (const entrant of [true, false]) {
    const reader = preparePerformanceReader({
      actions: [], events: [], cues: [], contacts: [], simulations: [], interactions: [], custody: [],
    }, interval, ({ filmSecond, side }) => {
      const end = filmSecond === 1 && side !== "left";
      const a = { ...person(), motion: null, frames: [] };
      const b = { ...a, id: "b" };
      return { success: true, value: { filmSecond, performers: entrant && !end ? [a] : [b, a],
        shapes: [solid("a", 0, 0.125), ...(!entrant || end ? [solid("b", 1, end ? 1 : 0.25)] : [])],
        effects: [], flights: [], inHand: [], groupContacts: [] } };
    });
    const motion = audit(reader);
    const request: Reader.IInspection = { interval, clearance: 0, pair: ["a", "b"], representation: "proxy" };
    const result = motion.inspect(reader, { ...request, terminal: true });
    assert.ok(result.success && result.value.verdict.type === "violation");
    assert.equal(result.value.verdict.witness.filmTime, 1);
    assert.ok(result.value.evidence.some((e) => "filmSecond" in e.domain && e.domain.filmSecond === 1));
    const report = motion.check(reader, rate);
    assert.ok(report.success && report.value.some((row) => row.verdict.type === "violation"));
    if (!entrant) {
      const open = motion.inspect(reader, request);
      assert.ok(open.success && open.value.verdict.type === "undecided");
    }
  }
});

test("projected distances, travel and oriented measurements require only the observed axes", () => {
  const reader = take((t) => ({ ...person(), frames: [
    joint("hips", t, 1 - t), joint("leftFoot", -1), joint("rightFoot", 1), joint("head", 0, 1, 30),
  ] }));
  const motion = audit(reader);
  const first = { type: "joint", performer: "a", path: ["hips"] } as const;
  const at = { filmSecond: 1 };
  const movement = { first, second: first, at, firstAt: { filmSecond: 0 } };
  assert.equal(motion.compareFrames(reader, { ...movement, measure: "rise" }).value?.value, -1);
  assert.equal(motion.compareFrames(reader, { ...movement, measure: "horizontal" }).value?.value, 1);
  assert.equal(motion.compareFrames(reader, { ...movement, measure: "distance" }).value?.value, Math.sqrt(2));
  const up = { type: "point", point: origin, normal: { ...origin, y: 1 } } as const;
  const rim = { type: "site", performer: "glass", path: ["rim"] } as const;
  assert.equal(motion.compareFrames(reader, { first: up, second: rim, at, measure: "opposition" }).value?.value, 0);
  assert.ok(!motion.compareFrames(reader, { first: rim, second: up, at, measure: "aim" }).success);
  assert.ok(!motion.compareFrames(reader, { first, second: first, at, measure: "aim" }).success);
  assert.equal(motion.compareFrames(reader, { first, second: up, at, measure: "aim" }).value?.value, 90);
  const pitch = motion.compareFrames(reader, { first: { ...first, path: ["head"] }, second: up, at, measure: "elevation" });
  assert.ok(pitch.success && Math.abs(pitch.value.value + 30) < 1e-12);
  const centre = motion.compareFrames(reader, { first: { type: "midpoint", performer: "a",
    bones: ["leftFoot", "rightFoot"] }, second: { type: "centerOfMass", performer: "a" }, at, measure: "horizontal" });
  assert.equal(centre.value?.value, 1);
  assert.equal(motion.compareFrames(reader, { first, second: { type: "point", point: { ...origin, z: -1 } },
    at, measure: "depth" }).value?.value, -1);
  const range = { subject: "a", at, along: up.normal, bones: ["hips"] } as const;
  assert.deepEqual(motion.boneExtent(reader, range).value, { min: -0.125, max: 0.125 });
  assert.ok(!motion.boneExtent(reader, { ...range, bones: ["hips", "leftFoot"] }).success);
  assert.ok(!motion.boneExtent(reader, { ...range, along: origin }).success);
});

test("entity observations retain each part and stance fault and the root's downward acceleration", () => {
  const reader = preparePerformanceReader({
    actions: [], events: [], cues: [], contacts: [], simulations: [], interactions: [], custody: [],
  }, interval, ({ filmSecond: t }) => {
    const root = { ...frame, position: { ...origin, y: 6 * t * (1 - t) } };
    const site: Reader.IFrame = { type: "site", performer: "a", path: ["pad"],
      world: T.of({ x: t / 10, y: t / 20, z: 0 }, frame.rotation) };
    const row = { ...person(), motion: null, root, frames: [joint("bar", t === 1 ? 1 : 0), site] };
    return { success: true, value: { filmSecond: t, performers: [row], inHand: [], flights: [], effects: [],
      groupContacts: [], shapes: [{ entryId: "a", id: "solid", partId: "wheel", anchored: false, material: null,
        frame, geometry: { kind: "sphere", radius: 0.125 },
        bounds: { min: { x: -0.125, y: -0.125, z: -0.125 }, max: { x: 0.125, y: 0.125, z: 0.125 } } }] } };
  });
  const report = entityVerdicts(reader, "a", rate, [{ effector: "pad", start: 0, end: Infinity }], () => 0);
  assert.ok(report.success && !report.value.clean);
  assert.deepEqual(Object.fromEntries(report.value.findings.map((f) => [f.check, f.value])),
    { floor: 0.125, jump: 1, slip: 0.1, lift: 0.05, pull: 12 });
  assert.ok(!entityVerdicts(reader, "a", rate, [{ effector: "absent", ...interval }], () => 0).success);
});

function site(name: string, x: number, y: number, z: number): Reader.IFrame {
  return { type: "site", performer: "a", path: [name], world: T.of({ x, y, z }, frame.rotation) };
}

test("a held ball ignores heel travel, an ordinary plant remembers the heel through a rocker", () => {
  const contact = { ...feet[0]!, start: 0.125, end: 0.625 };
  const request = { subject: "a", rate: { numerator: 4, denominator: 1 } };
  const points = (t: number) => ({ ...person(), frames: [
    site("heelLeft", t === 0.625 ? 0.04 : 0, t === 0.375 ? 0.01 : 0, t === 0.625 ? 0.03 : 0),
    site("ballLeft", 0, -0.0000005, 0.18), site("toeLeft", 0, 0.01, 0.24),
  ] });
  const ordinary = take(points, [{ ...contact, socket: undefined }]);
  const motion = audit(ordinary);
  assert.ok(!motion.plantPeaks(ordinary, { ...request, rate: { numerator: 2 ** 52, denominator: 1 } }).success);
  const result = motion.plantPeaks(ordinary, request);
  assert.ok(result.success && result.value.slip && result.value.grounded);
  assert.equal(result.value.slip.filmSecond, 0.625);
  assert.ok(Math.abs(result.value.slip.value - 0.05) < 1e-12);
  assert.equal(result.value.grounded.filmSecond, 0.375);
  assert.equal(result.value.grounded.value, 0.0000005);
  const pivot = take(points, [{ ...contact, socket: { type: "named", name: "ball" } }]);
  const held = motion.plantPeaks(pivot, request);
  assert.ok(held.success && held.value.slip?.value === 0 && held.value.slip.filmSecond === 0.125);
  const moving = take((t) => ({ ...person(), frames: [site("ballLeft", t === 0.625 ? 0.03 : 0, 0.01, 0.18)] }),
    [{ ...contact, socket: "ball" }]);
  assert.equal(motion.plantPeaks(moving, request).value?.slip?.value, 0.03);
  assert.ok(!motion.plantPeaks(take(() => person()), request).success);
  assert.deepEqual(motion.plantPeaks(take(points, []), request).value, { slip: null, grounded: null });
  assert.ok(!motion.plantPeaks(take(points, [{ ...contact, start: -1 }]), request).success);
});

test("two complete soles bound a signed stability margin at a covered central observation", () => {
  const soles = (x: number) => ({ ...person(), frames: [joint("hips", x, 1),
    site("heelLeft", 1, 0, -1), site("ballLeft", 1, 0, 0), site("toeLeft", 1, 0, 1),
    site("heelRight", -1, 0, -1), site("ballRight", -1, 0, 0), site("toeRight", -1, 0, 1)] });
  const channel = { type: "position", entity: "a", name: "root", frame: "world" } as const;
  function tracked(x: number, tracks: IPlacedTrack[] = [], limit?: "limb" | "antipodal"): Reader {
    const plan = prepareRootTracks(soles(x), [{ entryId: "a", id: "hip", partId: "hips", anchored: false,
      material: null, frame, geometry: { kind: "sphere", radius: 0.125 },
      bounds: { min: { x: -0.125, y: -0.125, z: -0.125 }, max: { x: 0.125, y: 0.125, z: 0.125 } } }], tracks, interval);
    const reader = preparePerformanceReader({
      actions: [], events: [], cues: [], contacts: [], simulations: [], interactions: [], custody: [],
    }, interval, (instant) => {
      const sample = plan.sample(instant);
      const subject = instant.side !== "left" ? sample.subject :
        limit === "limb" ? soles(2) : limit === "antipodal" ?
          { ...sample.subject, root: { ...frame, rotation: { x: 0, y: 0, z: 0, w: -1 } } } : sample.subject;
      return { success: true, value: { filmSecond: instant.filmSecond, performers: [subject],
        shapes: sample.shapes, effects: [], flights: [], inHand: [], groupContacts: [] } };
    }, take(() => soles(x)));
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope([plan]) });
    return reader;
  }
  const still = tracked(0);
  const motion = audit(still);
  const request = { subject: "a", at: { filmSecond: 0.5 }, halfStep: 1 / 240, pendulumHipHeights: 1.34 };
  assert.equal(motion.stabilityMargin(still, request).value, 1);
  assert.ok(!motion.stabilityMargin(tracked(0, [], "limb"), request).success);
  assert.equal(motion.stabilityMargin(tracked(0, [], "antipodal"), request).value, 1);
  assert.equal(motion.stabilityMargin(tracked(2), request).value, -1);
  const moving = tracked(0, [{ performer: "a", action: "walk", start: 0, end: 1, stop: 1,
    command: { type: "curve", start: "start", end: "end", shape: "linear",
      keys: { type: "position", channel, from: origin, to: { ...origin, x: 4 } } } }]);
  const leaving = motion.stabilityMargin(moving, request);
  assert.ok(leaving.success && leaving.value < 0);
  assert.ok(!motion.stabilityMargin(still, { ...request, at: { filmSecond: 0 } }).success);
  assert.ok(!motion.stabilityMargin(take(() => person()), request).success);
  const jump = tracked(0, [{ performer: "a", action: "jump", start: 0.501, end: 1, stop: 1,
    command: { type: "hold", start: "start", end: "end",
      constant: { type: "position", channel, value: { ...origin, x: 1 } } } }]);
  assert.ok(!motion.stabilityMargin(jump, request).success);
  assert.ok(!motion.stabilityMargin(take(() => soles(0)), request).success);
});

test("a new shape in the left limit can witness a breach even when absent at the exact closing pose", () => {
  const reader = preparePerformanceReader({
    actions: [], events: [], cues: [], contacts: [], simulations: [], interactions: [], custody: [],
  }, interval, ({ filmSecond, side }) => {
    const a = { ...person(), motion: null, frames: [] };
    const entry = { id: "old", partId: "body", frame, anchored: false, material: null,
      geometry: { kind: "sphere", radius: 0.125 } as const,
      bounds: { min: { x: -0.125, y: -0.125, z: -0.125 }, max: { x: 0.125, y: 0.125, z: 0.125 } } };
    const shapes = [{ ...entry, entryId: "a" }];
    if (filmSecond === 1 && side === "left") shapes.push({ ...entry, entryId: "b", id: "late" });
    return { success: true, value: { filmSecond, performers: [a, { ...a, id: "b" }], shapes,
      effects: [], flights: [], inHand: [], groupContacts: [] } };
  });
  const result = audit(reader).inspect(reader, { pair: ["a", "b"], interval, clearance: 0, representation: "proxy" });
  assert.ok(result.success && result.value.verdict.type === "violation");
  assert.deepEqual(result.value.evidence.find((e) => e.shapes[1] === "late")?.domain, { filmSecond: 1, side: "left" });
});

test("bearing projection keeps the origin and the signs of forward and transverse offsets", () => {
  const reader = take(() => person());
  const motion = audit(reader);
  const from = { x: 1, y: 2, z: 5 };
  const first = { type: "bearing", from, to: { x: 1, y: 37, z: 7 }, direction: "along" } as const;
  const second = { type: "point", point: { x: 4, y: 7, z: 1 } } as const;
  const props = { first, second, measure: "projection", at: { filmSecond: 0 } } as const;
  assert.equal(motion.compareFrames(reader, props).value?.value, -4);
  assert.equal(motion.compareFrames(reader, { ...props,
    first: { ...first, direction: "across" } }).value?.value, 3);
  assert.equal(motion.compareFrames(reader, { ...props,
    first: { ...first, to: { ...from, x: 3 }, direction: "across" } }).value?.value, 4);
  assert.equal(motion.compareFrames(reader, { ...props, first: { ...first, to: { ...from, y: 3 } } }).success, false);
  assert.equal(motion.compareFrames(reader, { ...props, first: second }).success, false);
  assert.equal(motion.compareFrames(reader, { ...props, first: { ...second, normal: origin } }).success, false);
});

test("posed segment mass and extents require no simulation materials or joint drives", () => {
  const { id, mass, centerOfMass, segments, provenance } = profile;
  const rig = { parents: new Map(), sites: new Map(),
    segments: { id, mass, centerOfMass, segments, provenance, joints: [] } };
  const actor = person(2);
  assert.deepEqual(humanSignature(actor, rig).centre(), { x: 2, y: 1, z: 0 });
  const reader = preparePerformanceReader({
    actions: [action], events: [], cues: [], contacts: [], simulations: [], interactions: [], custody: [],
  }, interval, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [actor], shapes: [], effects: [], flights: [], inHand: [], groupContacts: [],
  } }), undefined, undefined, undefined, new Map([["a", rig]]));
  const extent = audit(reader).boneExtent(reader, { subject: "a", bones: ["hips"],
    at: { filmSecond: 0 }, along: { ...origin, x: 1 } });
  assert.ok(extent.success);
  assert.deepEqual(extent.value, { min: 1.875, max: 2.125 });
});

test("geometry-only projections skip nonphysical parents and share one sampled grid", () => {
  const geometry = carrierGeometry(new Map([
    ["hips", null], ["spine", "hips"], ["chest", "spine"],
  ]), { hips: [shape], chest: [shape] });
  assert.ok(geometry);
  assert.deepEqual(geometry.joints, [{ parent: "hips", child: "chest" }]);
  const rig = { parents: new Map(), sites: new Map(), geometry };
  const reads: number[] = [];
  const reader = preparePerformanceReader({
    actions: [action], events: [], cues: [], contacts: [], simulations: [], interactions: [], custody: [],
  }, interval, ({ filmSecond: t }) => {
    reads.push(t);
    return { success: true, value: { filmSecond: t, performers: [{ ...person(),
      frames: [joint("hips", t, 1), joint("chest", 2 - t, 2)] }],
      shapes: [], effects: [], flights: [], inHand: [], groupContacts: [],
    } };
  }, undefined, undefined, undefined, new Map([["a", rig]]));
  const measurement = { subject: "a", bones: "all", at: { interval, rate }, along: { ...origin, x: 1 } } as const;
  const motion = audit(reader);
  assert.deepEqual(motion.boneExtent(reader, measurement).value, { min: -0.125, max: 2.125 });
  assert.deepEqual(reads, [0, 0.5, 1]);
  assert.equal(humanSignature(person(), rig).centre(), null);
  assert.equal(motion.boneExtent(reader, { ...measurement, bones: ["spine"] }).success, false);
  const minimum = motion.compareFrames(reader, {
    first: { type: "joint", performer: "a", path: ["hips"] },
    second: { type: "joint", performer: "a", path: ["chest"] },
    at: measurement.at, extremum: "minimum", measure: "horizontal",
  });
  assert.deepEqual(minimum.value, { value: 0, filmSecond: 1 });
});

test("joint segments supply the included knee angle without inventing a roll", () => {
  const reader = take(() => ({ ...person(), frames: [
    joint("leftUpperLeg", 1, 2), joint("leftLowerLeg", 1, 0), joint("leftFoot", 4, 0),
  ] }));
  const { compareFrames } = audit(reader);
  const first = { type: "segment", performer: "a", bones: ["leftLowerLeg", "leftUpperLeg"] } as const;
  const second = { ...first, bones: ["leftLowerLeg", "leftFoot"] } as const;
  const at = { filmSecond: 1 };
  assert.equal(compareFrames(reader, { first, second, at, measure: "tilt" }).value?.value, 90);
  assert.ok(!compareFrames(reader, { first, second, at, measure: "aim" }).success);
  assert.ok(!compareFrames(reader, { first, second: { ...second, bones: ["leftFoot", "leftFoot"] },
    at, measure: "tilt" }).success);
});
test("distance peaks use the first plateau sample and never inject contact boundaries", () => {
  const times: number[] = [];
  const reader = take((t) => {
    times.push(t);
    return person(t === 1 / 48 ? 99 : [0, 2, 2, 0, 3][Math.round(t * 24)]!);
  }, [{ ...feet[0]!, start: 1 / 48 }]);
  const at = { interval: { start: 0, end: 4 / 24 }, rate: { numerator: 24, denominator: 1 } };
  const first = { type: "joint", performer: "a", path: ["hips"] } as const;
  const second = { type: "point", point: { x: 0, y: 1, z: 0 } } as const;
  const pairs = [{ first, second }, { first: second, second: first }];
  const motion = audit(reader);
  assert.deepEqual(motion.distancePeaks(reader, { at, pairs, above: 1 }).value, [
    { pair: 0, filmSecond: 1 / 24, value: 2 },
    { pair: 1, filmSecond: 1 / 24, value: 2 },
  ]);
  assert.deepEqual(times, [0, 1 / 24, 2 / 24, 3 / 24, 4 / 24]);
  assert.deepEqual(motion.distancePeaks(reader, { at, pairs, above: 2 }).value, []);
  assert.equal(motion.distancePeaks(reader, { at, pairs: [], above: 2 }).success, false);
});

test("speed uses adjacent samples, timestamps the later sample and refuses incomplete observations", () => {
  const reader = take((t) => person(t === 0.5 ? 2 : 0));
  const frames = [{ type: "joint", performer: "a", path: ["hips"] }] as const;
  const motion = audit(reader);
  const at = { rate, interval };
  assert.deepEqual(motion.peakSpeed(reader, { at, frames }).value, { filmSecond: 0.5, value: 4 });
  assert.equal(motion.peakSpeed(reader, { at: { rate, interval: { start: 0, end: 0.25 } }, frames }).success, false);
  const missing = { type: "site", performer: "a", path: ["fistLeft"] } as const;
  assert.equal(motion.peakSpeed(reader, { at, frames: [...frames, missing] }).success, false);
  assert.equal(motion.distancePeaks(reader, { at, pairs: [{ first: frames[0], second: missing }], above: 0 }).success, false);
});
test("the capture secant restarts after a flight with no extrapolation across the gap", () => {
  const plants = feet.flatMap((foot) => [{ ...foot, end: 0.25 }, { ...foot, start: 0.75 }]);
  const actor = (t: number) => person(t === 0.5 ? 10 : 0);
  const grid = { numerator: 4, denominator: 1 };
  const reader = take(actor, plants, [action], [{ start: 0.25, end: 0.75 }]);
  const result = audit(reader).check(reader, grid);
  assert.ok(result.success);
  assert.equal(result.value[0]?.verdict.type, "sampled");
  assert.deepEqual(result.value[0]?.samples, [0, 0.25, 0.75, 1]);
  const unknown = take(actor, plants);
  const gap = audit(unknown).check(unknown, grid);
  assert.ok(gap.success && gap.value[0]?.verdict.type === "undecided");
});

test("stationary suspension uses each displayed grip and its own load without a floor polygon", () => {
  const grips: Reader.IContact[] = (["leftHand", "rightHand"] as const).map((part, i) => ({
    performer: "a", action: "stand", kind: "grip", part, counterpart: null, start: 0, end: 1,
    load: i ? 0.75 : 0.25, support: { kind: "ground", frame },
  }));
  const held = (x: number) => take(() => ({ ...person(x),
    frames: [...person(x).frames, site("gripLeft", -1, 2, 0), site("gripRight", 1, 2, 0)] }), grips);
  const centered = held(0.5);
  const result = audit(centered).humanVerdicts(centered, rate);
  assert.ok(result.success && !result.value.errors?.some((e) => e.axis === "balance" || e.axis === "statics"));
  assert.ok(!result.value.findings.some((f) => f.check === "statics"));
  const offset = held(0);
  const report = audit(offset).humanVerdicts(offset, rate);
  assert.ok(report.success && report.value.findings.some((f) => f.check === "statics" && f.value === 0.5));
  const absent = take(() => person(), grips.map(({ load, ...contact }) => contact));
  const unresolved = audit(absent).check(absent, rate);
  assert.ok(unresolved.success && unresolved.value[0]?.verdict.type === "undecided");
});

test("closed action seams refine only sparse double support and measure the new poses", () => {
  const plants = feet.flatMap((foot) => [
    { ...foot, end: 0.5 },
    { ...foot, start: 0.5, end: foot.part === "leftFoot" ? 1 : 0.53125 },
  ]);
  const times: number[] = [];
  const reader = take((t) => {
    times.push(t);
    return person();
  }, plants);
  const result = audit(reader).check(reader, { numerator: 4, denominator: 1 });
  assert.ok(result.success);
  assert.equal(result.value[0]?.verdict.type, "sampled");
  assert.deepEqual(result.value[0]?.samples, [0, 0.25, 0.515625, 0.53125]);
  assert.deepEqual(times, [0, 0.25, 0.5, 0.515625, 0.53125, 0.75, 1]);
  const moving = take((t) => person(t === 0.515625 ? 0.5 : 0), plants);
  const violation = audit(moving).check(moving, rate);
  assert.ok(violation.success && violation.value[0]?.verdict.type === "violation");
});

test("a short stand surrounded by overlapping windows needs two distinct interior observations", () => {
  const plants = feet.flatMap((foot) => [
    { ...foot, end: 0.25 },
    { ...foot, start: 0.25, end: 0.75 },
    { ...foot, start: 0.75 },
  ]);
  for (const numerator of [1, 2]) {
    const times: number[] = [];
    const reader = take((t) => {
      times.push(t);
      return person();
    }, plants);
    const result = audit(reader).check(reader, { numerator, denominator: 1 });
    assert.ok(result.success && result.value[0]?.verdict.type === "sampled");
    assert.deepEqual(times, [0, 0.125, 0.25, 0.375, 0.5, 0.75, 0.875, 1]);
    assert.deepEqual(result.value[0].samples, [0, 0.125, 0.375, 0.5, 0.875, 1]);
  }
});

test("an unrepresentable double support between shared endpoints cannot pass", () => {
  const next = 0.5 + Number.EPSILON / 2;
  const reader = take(() => person(), feet.flatMap((foot) => [
    { ...foot, end: 0.5 },
    { ...foot, start: 0.5, end: next },
    { ...foot, start: next },
  ]));
  const result = audit(reader).check(reader, rate);
  assert.ok(result.success && result.value[0]?.verdict.type === "undecided");
});

test("densifying the audit grid never scans inactive bearing windows again", () => {
  let reads = 0;
  const plants = Array.from({ length: 16 }, (_, i) => feet.map((foot) => ({
    ...foot, get start() { ++reads; return i / 16; }, end: (i + 1) / 16,
  }))).flat();
  const reader = take(() => person(), plants);
  function measure(numerator: number) {
    reads = 0;
    const result = audit(reader).check(reader, { numerator, denominator: 1 });
    assert.ok(result.success && result.value[0]?.verdict.type === "sampled");
    return reads;
  }
  const sparse = measure(64);
  assert.ok(sparse > 0);
  assert.equal(measure(256), sparse);
});

test("partner forearm or hand bearing during ground locomotion still catches free-foot skate", () => {
  for (const part of ["rightHand", "leftLowerArm"] as const) {
    const contacts: Reader.IContact[] = [
      feet[0]!,
      {
        performer: "a", action: "stand", start: 0, end: 1, part, kind: "bear", counterpart: "b",
        support: { kind: "person", subject: "b", type: "region", region: "backLeft" },
      },
    ];
    const reader = take((t) => ({
      ...person(),
      frames: [
        joint("hips", 0, 1),
        joint("leftFoot", -1),
        joint("rightFoot", 1 + 0.4 * t),
        site("heelLeft", -1, 0, -0.05), site("ballLeft", -1, 0, 0.05), site("toeLeft", -1, 0, 0.1),
        site("heelRight", 1 + 0.4 * t, 0, -0.05), site("ballRight", 1 + 0.4 * t, 0, 0.05), site("toeRight", 1 + 0.4 * t, 0, 0.1),
      ],
    }), contacts);
    const result = audit(reader).humanVerdicts(reader, { numerator: 4, denominator: 1 });
    assert.ok(result.success);
    assert.ok(
      result.value.findings.some((f) => f.check === "skate" && f.where === "rightFoot"),
      `expected skate finding for partner ${part} bear: ${JSON.stringify(result.value)}`,
    );
  }
});

test("an authentically trunk-borne suspended carry with no ground contacts does not falsely flag free-foot skate", () => {
  const contacts: Reader.IContact[] = [
    {
      performer: "a", action: "stand", start: 0, end: 1, part: "chest", region: "abdomen",
      kind: "bear", counterpart: "b",
      support: { kind: "person", subject: "b", type: "region", region: "shoulderRight" },
    },
  ];
  const reader = take((t) => ({
    ...person(),
    frames: [
      joint("hips", 0.3 * t, 1.2),
      joint("leftFoot", -0.2 + 0.3 * t, 0.5),
      joint("rightFoot", 0.2 + 0.3 * t, 0.5),
      site("heelLeft", -0.2 + 0.3 * t, 0.5, -0.05),
      site("heelRight", 0.2 + 0.3 * t, 0.5, -0.05),
    ],
  }), contacts);
  const result = audit(reader).humanVerdicts(reader, { numerator: 4, denominator: 1 });
  assert.ok(result.success);
  assert.ok(!result.value.findings.some((f) => f.check === "skate"), JSON.stringify(result.value.findings));
  assert.ok(!result.value.errors?.some((e) => e.axis === "skate"), JSON.stringify(result.value.errors));
});

test("handing off from expiring ground feet to a continuing ground seat preserves a continuous free-foot support frame", () => {
  const contacts: Reader.IContact[] = [
    { performer: "a", action: "sitBack", start: 0, end: 1, part: "leftFoot", kind: "pivot",
      counterpart: null, support: { kind: "ground", height: 0 }, socket: { type: "point", point: { x: 0, y: 0, z: 0 } } },
    { performer: "a", action: "sitBack", start: 0, end: 1, part: "rightFoot", kind: "pivot",
      counterpart: null, support: { kind: "ground", height: 0 }, socket: { type: "point", point: { x: 0, y: 0, z: 0 } } },
    { performer: "a", action: "sitBack", start: 1, end: 2, part: "seat", kind: "seat",
      counterpart: null, support: { kind: "ground", height: 0 } },
  ];
  const reader = take((t) => {
    const lift = t > 1 ? (t - 1) * 0.2 : 0;
    return {
      ...person(),
      frames: [
        joint("hips", 0, 0.5 - lift * 0.5),
        joint("leftFoot", -0.2, lift),
        joint("rightFoot", 0.2, lift),
        site("heelLeft", -0.2, lift, -0.05),
        site("heelRight", 0.2, lift, -0.05),
      ],
    };
  }, contacts);
  const result = audit(reader).humanVerdicts(reader, { numerator: 4, denominator: 1 });
  assert.ok(result.success);
  assert.ok(!result.value.errors?.some((e) => e.axis === "skate"), JSON.stringify(result.value.errors));
});

test("feet on two contact planes bound the capture point by both pendulum lengths", () => {
  const seconds = (length: number) => Math.sqrt(length / 9.80665);
  for (const height of [-1.3877787807814457e-17, 0.25]) {
    const treads: Reader.IContact[] = [feet[0]!, { ...feet[1]!,
      support: { kind: "ground", frame: { ...frame, position: { ...origin, y: height } }, point: { ...origin, x: 1 } } }];
    // Moving out, the longest pendulum reaches farthest. Moving in, the
    // shortest one leaves the capture point farthest behind.
    for (const [start, speed, expected] of [
      [0.9, 0.2, 0.1 + 0.2 * seconds(1)], [1.3, -0.2, 0.3 - 0.2 * seconds(1 - Math.max(0, height))],
    ] as const) {
      const reader = take((t) => person(start + speed * t), treads);
      const result = audit(reader).humanVerdicts(reader, rate);
      assert.ok(result.success && !result.value.errors?.some((e) => e.axis === "balance"));
      const found = result.value.findings.find((f) => f.check === "balance");
      assert.ok(found && Math.abs(found.value - expected) < 1e-12, `${height} ${speed}: ${found?.value} ${expected}`);
    }
  }
});

test("a foot pressed on the performer's own body adds no external support", () => {
  const contacts: Reader.IContact[] = [feet[1]!, { performer: "a", action: "stand", start: 0, end: 1,
    part: "leftFoot", kind: "bear", counterpart: null,
    support: { kind: "person", subject: "a", type: "region", region: "hipRight" } }];
  const reader = take(() => person(), contacts);
  const result = audit(reader).humanVerdicts(reader, rate);
  assert.ok(result.success);
  assert.ok(!result.value.errors?.some((e) => e.axis === "balance"), JSON.stringify(result.value.errors));
  const alone = take(() => person(), contacts.slice(1));
  const unsupported = audit(alone).humanVerdicts(alone, rate);
  assert.ok(unsupported.success && unsupported.value.errors?.some((e) => e.axis === "balance"));
});

test("a momentary touch measures the secant over the foot that keeps bearing", () => {
  for (const at of [0, 0.5]) {
    const contacts = [feet[0]!, { ...feet[1]!, start: at, end: at }];
    const still = take(() => person(), contacts);
    const steady = audit(still).check(still, rate);
    assert.ok(steady.success);
    assert.equal(steady.value[0]!.verdict.type, "sampled");
    assert.deepEqual(steady.value[0]!.samples, [at]);
    const moving = take((t) => person(4 * (t - at)), contacts);
    const thrown = audit(moving).humanVerdicts(moving, rate);
    assert.ok(thrown.success);
    const found = thrown.value.findings.find((f) => f.check === "balance");
    // A body that opens the interval at speed has to be caught by its feet. One
    // that crosses them at a constant speed presses straight down on them.
    if (at === 0) assert.ok(found?.time === at && Math.abs(found.value - (4 * Math.sqrt(1 / 9.80665) - 1)) < 1e-12);
    else assert.equal(found, undefined);
  }
});

test("a body between two feet falls when its acceleration moves the pressure past them", () => {
  const contacts = [feet[0]!, { ...feet[1]!, start: 0.5, end: 0.5 }];
  for (const share of [0.99, 1.01]) {
    // The mass is one metre up and midway, so it presses share metres behind itself.
    const reader = take((t) => person(share * 9.80665 * (t - 0.5) ** 2 / 2), contacts);
    const result = audit(reader).humanVerdicts(reader, rate);
    assert.ok(result.success);
    const found = result.value.findings.find((f) => f.check === "balance");
    if (share < 1) assert.equal(found, undefined);
    else assert.ok(found?.time === 0.5 && Math.abs(found.value - 0.01) < 1e-9 && found.where === "centre of pressure");
  }
});

test("a body that falls faster than gravity over its feet leaves its balance unresolved", () => {
  const contacts = [feet[0]!, { ...feet[1]!, start: 0.5, end: 0.5 }];
  const reader = take((t) => ({ ...person(), frames: [joint("hips", 0, 3 - 10 * (t - 0.5) ** 2 / 2), joint("leftFoot", -1), joint("rightFoot", 1)] }), contacts);
  const result = audit(reader).humanVerdicts(reader, rate);
  assert.ok(result.success);
  assert.ok(result.value.errors?.some((e) => e.axis === "balance"), JSON.stringify(result.value));
});

test("the ground still measures a free foot after the body is lifted onto a bar", () => {
  const contacts: Reader.IContact[] = [...feet.map((foot) => ({ ...foot, end: 0.5 })),
    { performer: "a", action: "stand", start: 0.5, end: 1, part: "leftHand", kind: "grip", load: 1, counterpart: null,
      support: { kind: "prop", subject: "glass", point: "rim", carries: false } }];
  for (const lift of [0.3, 0.002]) {
    const reader = take((t) => {
      const x = t > 0.5 ? 0.4 * (t - 0.5) : 0, y = t > 0.5 ? lift : 0;
      return { ...person(), frames: [joint("hips", 0, 1), joint("leftFoot", -1 + x, y), joint("rightFoot", 1 + x, y),
        ...["heel", "ball", "toe"].flatMap((name) => [site(name + "Left", -1 + x, y, 0), site(name + "Right", 1 + x, y, 0)])] };
    }, contacts);
    const result = audit(reader).humanVerdicts(reader, { numerator: 4, denominator: 1 });
    assert.ok(result.success);
    assert.ok(!result.value.errors?.some((e) => e.axis === "skate"), JSON.stringify(result.value.errors));
    assert.equal(result.value.findings.some((f) => f.check === "skate"), lift < 0.006);
  }
});

test("a free foot between two treads is measured from the tread it left and the tread it reaches", () => {
  const tread = (part: "leftFoot" | "rightFoot", height: number, start: number, end: number): Reader.IContact =>
    ({ ...feet[0]!, part, start, end, support: { kind: "ground", height } });
  // The left foot leaves at 0.25 s, is free at 0.5 s and lands at 0.75 s.
  for (const [from, middle, to, skates] of [
    [-0.17, 0.3, 0.17, false], [-0.17, -0.168, 0.17, true], [-0.17, 0.172, 0.17, true],
    [0.17, -0.1, -0.17, false], [0.17, 0.168, -0.17, true], [0.17, -0.168, -0.17, true], [0.17, -0.3, -0.17, true],
  ] as const) {
    const contacts = [tread("rightFoot", 0, 0, 1), tread("leftFoot", from, 0, 0.25), tread("leftFoot", to, 0.75, 1)];
    const reader = take((t) => {
      const u = Math.min(1, Math.max(0, 2 * t - 0.5));
      const x = -0.2 + 0.2 * u;
      const y = u < 0.5 ? from + (middle - from) * 2 * u : middle + (to - middle) * (2 * u - 1);
      return { ...person(), frames: [joint("hips", 0, 1), joint("leftFoot", x, y), joint("rightFoot", 0.2),
        ...["heel", "ball", "toe"].flatMap((name) => [site(name + "Left", x, y, 0), site(name + "Right", 0.2, 0, 0)])] };
    }, contacts);
    const result = audit(reader).humanVerdicts(reader, { numerator: 4, denominator: 1 });
    assert.ok(result.success);
    assert.equal(result.value.findings.some((f) => f.check === "skate" && f.where === "leftFoot"), skates,
      `${from} ${middle} ${to}: ${JSON.stringify(result.value.findings)}`);
  }
});

test("a pose refused between two frames returns its own refusal", () => {
  const whole = take((t) => person(t));
  const refusal = motionFailure("motion.fit", "range", 8.64, "an admitted joint angle", "The fitted joint exceeds its range.");
  const reader: Reader = { ...whole, read: (instant) => instant.filmSecond === 0.25 ? refusal : whole.read(instant) };
  assert.deepEqual(audit(reader).humanVerdicts(reader, rate), refusal);
  assert.deepEqual(audit(reader).continuity(reader, "a", interval, rate), refusal);
});

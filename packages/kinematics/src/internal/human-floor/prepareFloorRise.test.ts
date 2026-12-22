import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieBone, IAutoMovieMotionHumanPartSupport, IAutoMovieRigidTransform, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { ISupportInput } from "../human-support/ISupportInput";
import { prepareFloorRise } from "./prepareFloorRise";

const origin: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

function biped(): IRig {
  const seg = (bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number, z = 0): IAutoMovieBone =>
    ({ bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z } } });
  const skeleton: IAutoMovieSkeleton = {
    id: "riser",
    bones: [
      seg("hips", null, 0, 0.9),
      seg("spine", "hips", 0, 0.25),
      seg("chest", "spine", 0, 0.25),
      seg("leftUpperArm", "chest", 0.2, 0.1),
      seg("leftLowerArm", "leftUpperArm", 0, -0.3),
      seg("leftHand", "leftLowerArm", 0, -0.25),
      seg("rightUpperArm", "chest", -0.2, 0.1),
      seg("rightLowerArm", "rightUpperArm", 0, -0.3),
      seg("rightHand", "rightLowerArm", 0, -0.25),
      seg("leftUpperLeg", "hips", 0.1, 0),
      seg("leftLowerLeg", "leftUpperLeg", 0, -0.4),
      seg("leftFoot", "leftLowerLeg", 0, -0.4),
      seg("leftToes", "leftFoot", 0, -0.1, 0.12),
      seg("rightUpperLeg", "hips", -0.1, 0),
      seg("rightLowerLeg", "rightUpperLeg", 0, -0.4),
      seg("rightFoot", "rightLowerLeg", 0, -0.4),
      seg("rightToes", "rightFoot", 0, -0.1, 0.12),
    ],
  };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const down = { x: 0, y: 0, z: 1, w: 0 };
  const sole = { position: { x: 0, y: -0.1, z: 0 }, rotation: down };
  const heel = { position: { x: 0, y: -0.1, z: -0.04 }, rotation: down };
  const ball = { position: { x: 0, y: -0.1, z: 0.08 }, rotation: down };
  const toe = { position: { x: 0, y: 0, z: 0.04 }, rotation: down };
  const knee = { position: { x: 0, y: 0, z: 0.05 }, rotation: down };
  const palm = { position: { x: 0, y: -0.08, z: 0 }, rotation: down };
  const shankShape = {
    id: "shank", kind: "capsule" as const,
    transform: { position: { x: 0, y: -0.2, z: 0 }, rotation: Q.identity() },
    radius: 0.05, halfLength: 0.18, material: "",
  };
  return {
    human: true,
    skeleton,
    parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map<string, { bone: IAutoMovieBone["bone"]; frame: IAutoMovieRigidTransform }>([
      ["hips", { bone: "hips", frame: origin }],
      ["soleLeft", { bone: "leftFoot", frame: sole }],
      ["soleRight", { bone: "rightFoot", frame: sole }],
      ["heelLeft", { bone: "leftFoot", frame: heel }],
      ["heelRight", { bone: "rightFoot", frame: heel }],
      ["ballLeft", { bone: "leftFoot", frame: ball }],
      ["ballRight", { bone: "rightFoot", frame: ball }],
      ["toeLeft", { bone: "leftToes", frame: toe }],
      ["toeRight", { bone: "rightToes", frame: toe }],
      ["kneeLeft", { bone: "leftLowerLeg", frame: knee }],
      ["kneeRight", { bone: "rightLowerLeg", frame: knee }],
      ["palmLeft", { bone: "leftHand", frame: palm }],
      ["palmRight", { bone: "rightHand", frame: palm }],
    ]),
    geometry: {
      joints: [],
      segments: [
        { bone: "leftLowerLeg", shapes: [shankShape] },
        { bone: "rightLowerLeg", shapes: [shankShape] },
      ],
    },
    segments: {
      id: "riser", mass: 60, centerOfMass: { x: 0, y: 0.9, z: 0 }, provenance: "Floor rise test",
      segments: [{
        bone: "hips", mass: 60, neutral: { position: { x: 0, y: 0.9, z: 0 }, rotation: Q.identity() },
        centerOfMass: { x: 0, y: 0, z: 0 }, shapes: [],
        inertia: { x: 8, y: 2, z: 8 }, inertiaRotation: Q.identity(),
      }],
      joints: [],
    },
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
}

test("prepareFloorRise partitions incompatible quadruped-to-squat-to-stood stances across a floor transfer", () => {
  const rig = biped();
  const bones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] });
  const props: IAutoMovieMotionHumanPartSupport<string>["props"] = {
    stances: [
      {
        time: "quad",
        contacts: [
          { effector: { type: "hand", side: "left" } },
          { effector: { type: "hand", side: "right" } },
          { effector: { type: "knee", side: "left" } },
          { effector: { type: "knee", side: "right" } },
          { effector: { type: "foot", side: "left", point: "toe" } },
          { effector: { type: "foot", side: "right", point: "toe" } },
        ],
      },
      {
        time: "squat",
        contacts: [
          { effector: { type: "foot", side: "left" } },
          { effector: { type: "foot", side: "right" } },
        ],
      },
      {
        time: "end",
        contacts: [
          { effector: { type: "foot", side: "left" } },
          { effector: { type: "foot", side: "right" } },
        ],
      },
    ],
    keys: [
      { time: "start", posture: "entered" },
      { time: "quad", posture: { trunk: { pitch: 85 }, both: { hip: 85, knee: 95 } } },
      { time: "squat", posture: { trunk: { pitch: 25 }, both: { hip: 105, knee: 110 } } },
      { time: "end", posture: { trunk: { pitch: 0 } } },
    ],
    ends: "standing",
  };
  const times = new Map([["start", 0], ["quad", 0.7], ["squat", 1.5], ["end", 2.3]]);
  const prone = { position: { x: 0, y: 0.12, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) };
  const input: ISupportInput = {
    row: {
      performer: "sol", action: "getUp", program: "getUp", occurrence: { root: "getUp", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 2.3 },
      entryBase: "lying", exitBase: "standing", defaults: [], variations: [], requested: undefined,
      instants: [...times.entries()].map(([name, filmSecond]) => ({ name, filmSecond })),
      events: [], decisive: null,
    },
    rig, times, root: prone, bones, entry: [], joints: [], end: 2.3,
    station: (t) => "kind" in t && t.kind === "point"
      ? { frame: { position: t.at, rotation: Q.identity() }, support: { kind: "ground", height: t.at.y } } : undefined,
  };
  const result = prepareFloorRise(input, props, origin);
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  const atStart = result.value.at(0, false);
  const atEnd = result.value.at(2.3, true);
  assert.ok(atStart.root.position.y < 0.3);
  assert.ok(Math.abs(atEnd.root.position.y) < 1e-3);
  assert.ok(result.value.contacts.some((c) => c.part === "leftFoot" && c.end === 2.3));
  assert.ok(result.value.contacts.some((c) => c.part === "rightFoot" && c.end === 2.3));
  const contacts = props.stances.slice(0, -1).flatMap(({ time, contacts }, i) =>
    contacts.map((contact) => ({ ...contact, start: time, end: props.stances[i + 1]!.time })));
  const windows = { contacts, keys: props.keys, ends: props.ends };
  const equivalent = prepareFloorRise(input, windows, origin);
  assert.ok(equivalent.success, equivalent.success ? undefined : JSON.stringify(equivalent.errors));
  for (const time of [2.3, 1.5, 0.7, 0])
    assert.deepEqual(equivalent.value.at(time, false).root, result.value.at(time, false).root);
  const reversed = contacts.map((contact, i) => i ? contact : { ...contact, start: "end" });
  assert.ok(!prepareFloorRise(input, { ...windows, contacts: reversed }, origin).success);
});

test("releasing floor bearings lift off before the next stance boundary", () => {
  const base = biped();
  const down = { x: 0, y: 0, z: 1, w: 0 };
  const seatShape = {
    id: "pelvis", kind: "capsule" as const,
    transform: { position: { x: 0, y: -0.05, z: 0 }, rotation: Q.identity() },
    radius: 0.1, halfLength: 0.08, material: "",
  };
  const sites = new Map(base.sites);
  sites.set("seat", { bone: "hips", frame: { position: { x: 0, y: -0.15, z: 0 }, rotation: down } });
  const rig: IRig = {
    ...base,
    sites,
    geometry: {
      joints: [],
      segments: [...base.geometry!.segments, { bone: "hips", shapes: [seatShape] }],
    },
  };
  const bones = rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] });
  const props: IAutoMovieMotionHumanPartSupport<string>["props"] = {
    stances: [
      {
        time: "clasp",
        contacts: [
          { effector: { type: "pelvis" } },
          { effector: { type: "foot", side: "left" } },
          { effector: { type: "foot", side: "right" } },
          { effector: { type: "hand", side: "left" } },
        ],
      },
      {
        time: "standing",
        contacts: [
          { effector: { type: "foot", side: "left" } },
          { effector: { type: "foot", side: "right" } },
        ],
      },
    ],
    keys: [
      { time: "start", posture: "entered" },
      { time: "clasp", posture: { both: { hip: 90, knee: 90 } } },
      { time: "standing", posture: { trunk: { pitch: 0 } } },
      { time: "end", posture: { trunk: { pitch: 0 } } },
    ],
    ends: "standing",
  };
  const times = new Map([["start", 0], ["clasp", 0.45], ["standing", 1.65], ["end", 2.1]]);
  const supine = { position: { x: 0, y: 0.12, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) };
  const input: ISupportInput = {
    row: {
      performer: "fox", action: "helpUp", program: "helpUp", occurrence: { root: "helpUp", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 2.1 },
      entryBase: "lying", exitBase: "standing", defaults: [], variations: [], requested: undefined,
      instants: [...times.entries()].map(([name, filmSecond]) => ({ name, filmSecond })),
      events: [], decisive: null,
    },
    rig, times, root: supine, bones, entry: [], joints: [], end: 2.1,
    station: (t) => "kind" in t && t.kind === "point"
      ? { frame: { position: t.at, rotation: Q.identity() }, support: { kind: "ground", height: t.at.y } } : undefined,
  };
  const result = prepareFloorRise(input, props, origin);
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  assert.ok(result.value.at(0.45, false).root.position.y < -0.5);
  assert.ok(Math.abs(result.value.at(1.65, false).root.position.y) < 1e-2);
  assert.ok(result.value.contacts.some((c) => c.part === "seat" && c.start === 0.45 && c.end === 0.45));
  assert.ok(result.value.contacts.some((c) => c.part === "leftFoot" && c.start === 0.45 && c.end === 2.1));
});

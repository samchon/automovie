import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { prepareHeldLook } from "./prepareHeldLook";

function link(bone: Bone, parent: Bone | null, y: number, x = 0): IAutoMovieBone {
  return { bone, parent, rest: { ...Transform.identity(), translation: { x, y, z: 0 } }, constraint: null };
}
const skeleton: IAutoMovieSkeleton = { id: "body", bones: [
  link("hips", null, 1), link("spine", "hips", 0.1), link("chest", "spine", 0.2), link("neck", "chest", 0.2),
  link("head", "neck", 0.1), link("leftEye", "head", 0.05, 0.03), link("rightEye", "head", 0.05, -0.03),
] };
const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = { human: true, skeleton, resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  sites: new Map(), parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])) };

/** The settled body leans its chest a little more each second. */
function settled(_: string, { filmSecond }: Reader.IInstant): Reader.ISubject {
  const pose = { skeleton: "body", root: null, joints: [{ bone: "chest" as const, flexion: 2 * filmSecond, abduction: 0, twist: 0 }] };
  return { id: "a", root: { position: V.create(), rotation: Q.identity() }, motion: { pose, expression: null },
    bones: rig.resolve!(pose), placement: null, frames: [], clinical: null, polygon: null, velocity: null,
    angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
}

/** The hand raises the screen before the chest. */
function screen(second: number): Frame {
  return { position: { x: 0.1, y: 1.2 + 0.05 * second, z: 0.5 }, rotation: Q.identity() };
}

function look(own: Partial<Extract<IHumanAction.Part, { type: "lookAt" }>["props"]> = {}, cut = 6): IHumanAction {
  return { row: {
    performer: "a", action: "read", program: "read", role: null, overlay: null,
    occurrence: { root: "read", path: ["read"], iterations: [] },
    entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: 0, end: cut }, decisive: null, requested: undefined, events: [],
    instants: [{ name: "start", filmSecond: 0 }, { name: "raise", filmSecond: 1 }, { name: "lower", filmSecond: 5 },
      { name: "end", filmSecond: 6 }],
  }, parts: [{ type: "lookAt", props: {
    target: { type: "site", entity: "phone", site: "screen" }, start: "raise", end: "lower", ...own,
  } }] };
}

function prepare(actions: readonly IHumanAction[], carrier: prepareHeldLook.IProps["carrier"] = (id, site, { filmSecond }) =>
  id === "phone" && site === "screen" ? screen(filmSecond) : undefined) {
  return prepareHeldLook({ actions, rigs: new Map([["a", rig]]), settled, carrier,
    pending: new Set(actions.flatMap(({ parts }) => parts)) });
}

/** Degrees between the line of sight of an eye and the way to the screen. */
function missed(subject: Reader.ISubject, eye: "leftEye" | "rightEye", second: number): number {
  const bone = subject.bones![Index[eye]]!;
  const sight = Q.rotateVector(bone.worldRotation, { x: 0, y: 0, z: 1 });
  return V.angleBetween(sight, V.subtract(screen(second).position, bone.worldPosition)) / Q.DEG2RAD;
}

test("both eyes follow what the hand carries, and the trunk stays where the bodies settled it", () => {
  const { value, refusals } = prepare([look()]);
  assert.deepEqual(refusals, []);
  assert.deepEqual(value.performers, ["a"]);
  for (const second of [2, 3, 3.7, 4]) {
    const laid = value.apply({ filmSecond: second }, settled("a", { filmSecond: second }));
    assert.ok(laid.success);
    for (const eye of ["leftEye", "rightEye"] as const) assert.ok(missed(laid.value, eye, second) < 0.1);
    const { joints } = laid.value.motion!.pose;
    assert.ok(nclose(joints.find(({ bone }) => bone === "chest")!.flexion!, 2 * second));
    assert.ok(!joints.some(({ bone }) => bone === "spine"));
  }
  for (const second of [0.5, 1, 5, 5.5]) {
    const body = settled("a", { filmSecond: second });
    assert.equal(value.apply({ filmSecond: second }, body).value, body);
  }
});

test("a cut action takes its look back by the cut, and one cut before its look plays none", () => {
  const cut = prepare([look({}, 3)]).value;
  const body = settled("a", { filmSecond: 3 });
  assert.equal(cut.apply({ filmSecond: 3 }, body).value, body);
  const early = prepare([look({}, 0.5)]);
  assert.deepEqual([early.value.performers.length, early.value.consumed.size, early.refusals.length], [0, 1, 0]);
});

test("names the look whose target nobody carries, is lost on the way, or would have moved the clock", () => {
  for (const { value, refusals } of [
    prepare([look()], () => undefined),
    prepare([look()], (_, __, { filmSecond }) => filmSecond < 3 ? screen(filmSecond) : undefined),
    prepare([look({ arrival: "seen" })]),
  ]) {
    assert.deepEqual(refusals.map(({ performer, action, entry }) => [performer, action, entry]), [["a", "read", 0]]);
    assert.equal(value.performers.length, 0);
    assert.equal(value.consumed.size, 1);
  }
});

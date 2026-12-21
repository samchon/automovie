import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { enteredSupports } from "./enteredSupports";
import type { IHumanAction } from "./IHumanAction";
import { prepareHumanTracks } from "./prepareHumanTracks";

const row: Reader.IAction = {
  performer: "a", action: "rest", program: "rest", occurrence: { root: "rest", path: [], iterations: [] },
  role: null, overlay: null, entry: 2, interval: { start: 2, end: 3 }, decisive: null,
  requested: undefined, entryBase: "seated", exitBase: "seated", defaults: [], variations: [], events: [],
  instants: [{ name: "start", filmSecond: 2 }, { name: "end", filmSecond: 3 }],
};
const fixed: Frame = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const seat: Reader.IContact = {
  performer: "a", action: "sit", start: 1, end: 2, part: "seat", kind: "seat",
  support: { kind: "prop", subject: "bench", point: "pad" }, counterpart: "bench",
};
const foot: Reader.IContact = { ...seat, part: "leftFoot", kind: "plant", counterpart: null,
  support: { kind: "ground", point: { x: 0, y: 0, z: 0 } } };
const handle: Reader.IContact = { ...seat, part: "leftHand", kind: "grip",
  support: { kind: "prop", subject: "bench", point: "rail", carries: false } };

test("a neutral stand and an entered gesture publish only measured plants and retain them across the seam", () => {
  const socket: Frame = { ...fixed, position: { x: 0, y: -0.125, z: 0 } };
  const rig: IRig = { human: true, parents: new Map(), sites: new Map([
    ["ballLeft", { bone: "leftFoot", frame: socket }],
    ["ballRight", { bone: "rightFoot", frame: socket }],
  ]) };
  function subject(height: number): Reader.ISubject {
    return {
      id: "a", root: fixed, placement: null, frames: [], motion: null, clinical: null, polygon: null,
      velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [],
      layers: [], coverage: null,
      bones: K.indexResolvedBones((["leftFoot", "rightFoot"] as const).map((bone) => ({
        bone, worldPosition: { x: bone === "leftFoot" ? 0.125 : -0.125,
          y: bone === "leftFoot" ? height : 0.125, z: 0 },
        worldRotation: fixed.rotation, localRotation: fixed.rotation,
      }))),
    };
  }
  const base: Reader.IAction = { ...row, entryBase: "standing", exitBase: "standing" };
  const next: IHumanAction = { row: { ...base, action: "next", entry: 3, interval: { start: 3, end: 4 } },
    parts: [{ type: "entered", props: {} }] };
  for (const type of ["stand", "entered"] as const) {
    const first: IHumanAction = { row: base, parts: [{ type, props: {} }] };
    const bound = prepareHumanTracks(subject(0.125), rig, [first, next]);
    assert.ok(bound.success);
    assert.deepEqual(bound.value.contacts.map((c) => [c.part, c.kind, c.start, c.end, c.support]), [
      ...[2, 3].flatMap((start) => ["leftFoot", "rightFoot"].map((part) =>
        [part, "plant", start, start + 1, { kind: "ground", height: 1 }])),
    ]);
    const raised = prepareHumanTracks(subject(0.25), rig, [first]);
    assert.ok(raised.success);
    assert.deepEqual(raised.value.contacts.map((c) => c.part), ["rightFoot"]);
  }
});

test("only the striking foot leaves its plant and returns at recovery, including an exact seam", () => {
  const entry = { type: "enteredStanding", props: {} } as const;
  const right: Reader.IContact = { ...foot, part: "rightFoot" };
  const clock: Reader.IAction = { ...row, entryBase: "standing", exitBase: "standing", instants: [
    ...row.instants, { name: "wind", filmSecond: 2.25 }, { name: "hit", filmSecond: 2.5 },
    { name: "back", filmSecond: 2.75 },
  ] };
  for (const end of ["back", "end", undefined, "missing"]) {
    const strike: IHumanAction.Part = { type: "strike", props: {
      limb: "leftLeg", start: "wind", time: "hit", end, speed: 2, follow: 0,
      effector: { type: "foot", side: "left", point: "instep" },
      target: { type: "world", transform: fixed }, outcome: { type: "land" },
    } };
    const result = enteredSupports({ row: clock, parts: [entry, strike] }, entry, [foot, right]);
    if (end === "missing") {
      assert.equal(result.success, false);
      continue;
    }
    assert.ok(result.success);
    assert.deepEqual(result.value.map(({ part, start, end }) => [part, start, end]), [
      ["leftFoot", 2, 2.25],
      ...(end ? [["leftFoot", end === "back" ? 2.75 : 3, 3]] : []),
      ["rightFoot", 2, 3],
    ]);
    const next = enteredSupports({ row: { ...clock, entry: 3, interval: { start: 3, end: 4 } },
      parts: [entry] }, entry, result.value, undefined, undefined, 3);
    assert.ok(next.success);
    assert.deepEqual(next.value.map(({ part }) => part), end ? ["leftFoot", "rightFoot"] : ["rightFoot"]);
  }
});

test("a borne participant defers to the shared body fit without inheriting planted feet", () => {
  const part = { type: "bearPerson", props: {
    role: "borne", partners: { bearer: "b", borne: "a" }, start: "start", end: "end",
    key: { rests: "abdomen", on: "sternum", turn: 180, pitch: 0,
      legs: [0, 0, 0], clings: [null, null], holds: [null, null] },
  } } as const;
  const action: IHumanAction = { row, parts: [{ type: "entered", props: {} }, part] };
  const pending = new Set<IHumanAction.Part>();
  const planned = prepareHumanTracks({ id: "a", root: fixed, placement: null, frames: [], motion: null,
    clinical: null, polygon: null, velocity: null, angularVelocity: null, surfaces: [], bindings: [],
    travel: [], limbs: [], layers: [], coverage: null, bones: null }, undefined, [action], pending);
  assert.ok(planned.success);
  assert.ok(pending.has(part));
  assert.deepEqual(planned.value.contacts, []);
});

test("stationary entry checks even unloaded fixed grips and retains their actual shares", () => {
  const part = { type: "entered", props: { require: { stationary: true } } } as const;
  const action = { row, parts: [part] };
  for (const contact of [handle, { ...handle, load: 0 }, { ...handle, load: 0.75 }, { ...seat, load: 0 }]) {
    assert.equal(enteredSupports(action, part, [contact], () => undefined).success, false);
    const next = enteredSupports(action, part, [contact], (id, point) =>
      id === "bench" && (point === "rail" || point === "pad") ? fixed : undefined);
    assert.ok(next.success);
    assert.deepEqual(next.value, [{ ...contact, action: "rest", start: 2, end: 3 }]);
  }
});

test("entry needs the requested bearing feet on the incoming side of a seam", () => {
  const part = { type: "entered", props: { require: { stationary: true, planted: ["left", "right"] } } } as const;
  const action = { row, parts: [part] };
  const right: Reader.IContact = { ...foot, part: "rightFoot", kind: "pivot" };
  for (const missing of [{ ...right, start: 2 }, { ...right, end: 1 }, { ...right, performer: "b" },
    { ...right, load: 0 }])
    assert.equal(enteredSupports(action, part, [seat, foot, missing], () => fixed).success, false);
  const good = enteredSupports(action, part, [seat, foot, right], () => fixed);
  assert.ok(good.success);
  assert.deepEqual(good.value.map((c) => c.part), ["seat", "leftFoot", "rightFoot"]);
});

test("arm release keeps the grip and drops the arm bearing without copying carried objects or strikes", () => {
  const part = { type: "entered", props: { releaseArm: "left" } } as const;
  const next = enteredSupports({ row, parts: [part] }, part, [
    { ...seat, part: "leftUpperArm", kind: "bear" }, { ...handle, load: 0.25 },
    { ...handle, part: "rightHand", support: { kind: "prop", subject: "box" } },
    { ...foot, kind: "strike" }, foot,
  ]);
  assert.ok(next.success);
  assert.deepEqual(next.value.map((c) => [c.part, c.load]), [["leftHand", 0.25], ["leftFoot", undefined]]);
});

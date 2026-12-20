import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareAerialClock } from "../human-aerial/prepareAerialClock";
import type { IRig } from "../performance/retainedRigs";
import { prepareHanging } from "./prepareHanging";
import { prepareHangingRelease } from "./prepareHangingRelease";

type Support = Extract<IHumanAction.Part, { type: "support" }>;

// Half a second of unpowered descent, facing the negative world Z axis.
const root: Frame = { position: { x: 1, y: Gravity.STANDARD / 8, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const rim: Frame = { ...root, position: { ...root.position, y: root.position.y + 2.125 } };
// Roundoff for metre-scale FK, a translated film clock and the free-flight arc.
const rounding: number = 1e-12;

function station(id: string, name?: string): Frame | undefined {
  return id === "ledge" && name === "rim" ? rim : undefined;
}

function rig(observe?: () => void): IRig {
  function bone(name: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return { bone: name, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } };
  }
  const skeleton: IAutoMovieSkeleton = { id: "climber", bones: [
    bone("hips", null, 0, 1),
    bone("leftHand", "hips", 0.25, 1), bone("rightHand", "hips", -0.25, 1),
    bone("leftUpperLeg", "hips", 0.125, 0), bone("leftLowerLeg", "leftUpperLeg", 0, -0.375),
    bone("leftFoot", "leftLowerLeg", 0, -0.5),
    bone("rightUpperLeg", "hips", -0.125, 0), bone("rightLowerLeg", "rightUpperLeg", 0, -0.375),
    bone("rightFoot", "rightLowerLeg", 0, -0.5),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const grip: Frame = { position: { x: 0, y: 0.125, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const sole: Frame = { ...grip, position: { x: 0, y: -0.125, z: 0 } };
  return {
    skeleton, parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>([
      ["gripLeft", { bone: "leftHand", frame: grip }], ["gripRight", { bone: "rightHand", frame: grip }],
      ["soleLeft", { bone: "leftFoot", frame: sole }], ["soleRight", { bone: "rightFoot", frame: sole }],
    ]),
    resolve(pose) {
      observe?.();
      return K.indexResolvedBones(resolve(pose));
    },
  };
}

function row(action: string, start: number, end: number, cut: number = end): Reader.IAction {
  return {
    action, performer: "a", program: "climb", occurrence: { root: action, path: [], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end: cut }, entryBase: "hanging",
    exitBase: "hanging", defaults: [], variations: [], requested: undefined, events: [], decisive: null,
    instants: [{ name: "start", filmSecond: start }, { name: "end", filmSecond: end }],
  };
}

const prior: Reader.IContact[] = (["rightHand", "leftHand"] as const).map((part) => ({
  performer: "a", action: "takeRim", part, kind: "grip", start: 1, end: 2, counterpart: "ledge",
  load: part === "leftHand" ? 0.75 : 0.25,
  support: { kind: "prop", subject: "ledge", point: "rim", carries: false },
}));

function hang(span: number = 0.25, rotation: Frame["rotation"] = Q.identity()): Support {
  return { type: "support", props: {
    balance: "free", ends: "hanging",
    contacts: (["left", "right"] as const).map((side) => ({
      effector: { type: "hand", side }, kind: "grip",
      target: { type: "offset", of: { type: "site", entity: "ledge", site: "rim" },
        transform: { position: { x: side === "left" ? span : -span, y: 0, z: 0 }, rotation } },
    })),
  } };
}

function drop(hold: number, cut?: number): IHumanAction {
  const parts: IHumanAction.Part[] = [
    { type: "entered", props: { require: { base: "hanging" } } },
    { type: "flightFall", props: { start: "release", end: "land" } },
    { type: "flightLand", props: { time: "land", end: "end", feet: "both" } },
  ];
  const clock = prepareAerialClock({ parts, entry: root });
  assert.ok(clock.success);
  const release: number = 3 + hold;
  const land: number = release + clock.value.seconds;
  const base = row("drop", 3, land + 0.5, cut);
  return { parts, aerial: clock.value, row: { ...base,
    exitBase: base.interval.end < release ? "hanging" : base.interval.end < land ? "airborne" : "standing",
    instants: [...base.instants, { name: "release", filmSecond: release }, { name: "land", filmSecond: land }],
  } };
}

test("a hold retains the two material offsets through release and hands off to both soles", () => {
  let reads: number = 0;
  let stations: number = 0;
  const body: IRig = rig(() => ++reads);
  const part: Support = hang();
  const held = prepareHanging({ row: row("hang", 2, 3), parts: [part] }, part, body, root, [], prior, (id, name) => {
    ++stations;
    return station(id, name);
  });
  assert.ok(held.success);
  const grips = held.value.contacts;
  assert.equal(grips.length, 2);
  assert.ok(grips.every((c) => c.kind === "grip" && c.action === "hang" && c.start === 2 && c.end === 3 &&
    c.support.kind === "prop" && c.support.point === "rim" && c.support.carries === false));
  assert.ok(nclose(grips[0]!.load! + grips[1]!.load!, 1, rounding));
  assert.deepEqual(grips.map((c) => [c.part, c.load]), [["leftHand", 0.75], ["rightHand", 0.25]]);
  const released = prepareHangingRelease(drop(0.5), body, root, [], grips, station);
  assert.ok(released.success);
  const { at, contacts, footfalls } = released.value;
  assert.deepEqual(contacts.map((c) => c.kind), ["grip", "grip", "plant", "plant"]);
  assert.ok(contacts.slice(0, 2).every((c) => c.start === 3 && c.end === 3.5 && c.counterpart === "ledge"));
  assert.deepEqual(contacts.slice(0, 2).map((c) => [c.part, c.load]), [["leftHand", 0.75], ["rightHand", 0.25]]);
  assert.ok(contacts.slice(2).every((c) => nclose(c.start, 4, rounding) && nclose(c.end, 4.5, rounding)));
  for (const t of [3.5, 3.125, 3, 3.5]) {
    assert.ok(vclose(at(t, true).root.position, held.value.at(3, true).root.position, rounding));
    assert.ok(nclose(at(t, true).velocity!.y, 0, rounding));
  }
  assert.ok(nclose(at(3.75, false).root.position.y, root.position.y * 0.75, rounding));
  assert.equal(footfalls.length, 2);
  assert.ok(footfalls.every((f) => nclose(f.point.y, 0, rounding) && nclose(f.velocity.y, -Gravity.STANDARD / 2, rounding)));
  assert.ok(nclose(at(4.5, true).velocity!.y, 0, rounding));
  assert.equal(reads, 2);
  assert.equal(stations, 1);
});

test("an unloaded grip stays unloaded and two unloaded grips cannot support a hang", () => {
  const body = rig();
  const part = hang();
  const action = { row: row("hang", 2, 3), parts: [part] };
  const unloaded = prior.map(({ load, ...contact }) => contact);
  assert.ok(!prepareHanging(action, part, body, root, [], unloaded, station).success);
  assert.ok(!prepareHanging(action, part, body, root, [], prior.map((c) => ({ ...c, load: 0 })), station).success);
  const held = prepareHanging(action, part, body, root, [], [
    unloaded[0]!, { ...prior[1]!, load: 1 },
  ], station);
  assert.ok(held.success);
  const released = prepareHangingRelease(drop(0.5), body, root, [], held.value.contacts, station);
  assert.ok(released.success);
  for (const contacts of [held.value.contacts, released.value.contacts.slice(0, 2)])
    assert.deepEqual(contacts.map((c) => [c.part, c.load]), [["leftHand", 1], ["rightHand", undefined]]);
});

test("a cut before release retains only the clipped grips and an immediate release leaves none", () => {
  const body: IRig = rig();
  const grips = prior.map((c) => ({ ...c, end: 3 }));
  const cut = prepareHangingRelease(drop(0.5, 3.25), body, root, [], grips, station);
  assert.ok(cut.success);
  assert.equal(cut.value.contacts.length, 2);
  assert.ok(cut.value.contacts.every((c) => c.kind === "grip" && c.end === 3.25));
  assert.equal(cut.value.footfalls.length, 0);
  const immediate = prepareHangingRelease(drop(0), body, root, [], grips, station);
  assert.ok(immediate.success);
  assert.deepEqual(immediate.value.contacts.map((c) => c.kind), ["plant", "plant"]);
  assert.ok(immediate.value.at(3.125, false).velocity!.y < 0);
});

test("a hanging label cannot replace the matching incoming hand pair or its fixed stations", () => {
  const body: IRig = rig();
  function hold(contacts: readonly Reader.IContact[], part: Support = hang()) {
    return prepareHanging({ row: row("hang", 2, 3), parts: [part] }, part, body, root, [], contacts, station);
  }
  assert.ok(!hold([]).success);
  assert.ok(!hold([prior[0]!, prior[0]!]).success);
  assert.ok(!hold(prior, hang(-0.25)).success);
  // The same point and normal with reversed forward would silently regrasp.
  assert.ok(!hold(prior, hang(0.25, { x: 0, y: 1, z: 0, w: 0 })).success);
  assert.ok(hold(prior, hang(0.25, { x: 0, y: 0, z: 0, w: -1 })).success);
  assert.ok(!hold(prior.map((c) => ({ ...c, end: 1.5 }))).success);
  assert.ok(!hold(prior.map((c) => ({ ...c, support: { kind: "prop", subject: "ledge", point: "rim" } }))).success);
  const action = drop(0.5);
  assert.ok(!prepareHangingRelease(action, body, root, [], [], station).success);
  const grips = prior.map((c) => ({ ...c, end: 3 }));
  assert.ok(!prepareHangingRelease(action, body, root, [], grips).success);
  assert.ok(!prepareHangingRelease(action, body, rim, [], grips, station).success);
  const sites = new Map(body.sites);
  sites.set("soleLeft", { bone: "leftFoot", frame: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } });
  const result = prepareHangingRelease(action, { ...body, sites }, root, [], grips, station);
  assert.ok(!result.success && result.errors[0]!.kind === "support");
});

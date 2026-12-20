import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieMotionHumanPerformance as Human,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRig, Rigs } from "../performance/retainedRigs";
import type { IGroupTrack } from "./IGroupTrack";
import type { IPreparedGroupContacts } from "./IPreparedGroupContacts";
import { prepareGroupContacts } from "./prepareGroupContacts";

const zero: Vector = { x: 0, y: 0, z: 0 };
const yaw = Q.prepareAxisAngle({ ...zero, y: 1 });
const marker: Human.IGroupMarkers = { type: "markers", bone: "hips", radius: 0.1 };
const pair: Human.IGroupContact = {
  a: { subject: "a", lateral: "left" }, b: { subject: "b", lateral: "left" }, start: 2, end: 7,
};
const next: Human.IGroupContact = {
  a: { subject: "b", lateral: "right" }, b: { subject: "c", lateral: "right" }, start: 2, end: 7,
};
const chain: Human.IGroupContacts = {
  anchor: "a", members: ["a", "b", "c"], material: marker, contacts: [pair, next],
};
const rig: IRig = { parents: new Map([["hips", null]]), sites: new Map() };
const rigs: Rigs = new Map([["a", rig], ["b", rig], ["c", rig], ["d", rig]]);

function snapshot(...groupContacts: Human.IGroupContacts[]): IPerformanceSnapshot {
  return {
    selection: { target: "performance", id: "stage" }, environment: undefined, groupContacts,
    performers: [], simulations: [], props: [], forces: [],
    timing: { interval: { start: 0, end: 10 }, performers: [...rigs.keys()], actions: [], tracks: [],
      calls: [], cues: [], events: [], interactions: [] },
  };
}

function actor(
  id: string,
  x: number = -6,
  height: number = 1,
  rotation: number = id === "b" ? 180 : 0,
  travel?: { at(time: number): number; speed: number; times: number[] },
): IGroupTrack {
  const bones: IAutoMovieResolvedBone[] = [];
  bones[Index.hips] = {
    bone: "hips", worldPosition: { ...zero, y: height }, localRotation: yaw(0), worldRotation: yaw(0),
  };
  const radius: number = marker.radius;
  const extent: Vector = { x: radius, y: radius, z: radius };
  return {
    id, groupMotion: { speed: travel?.speed ?? 0, spin: 0, joints: new Map(), times: travel?.times ?? [] },
    sample({ filmSecond }, offset = zero) {
      const root = { position: V.add({ x: x + (travel?.at(filmSecond) ?? 0), y: 0, z: 5 }, offset),
        rotation: yaw(rotation) };
      const subject: Reader.ISubject = {
        id, root, placement: null, bones, frames: [], clinical: null, motion: null, polygon: null, layers: [],
        velocity: null, angularVelocity: null, surfaces: [], bindings: [], limbs: [], travel: [], coverage: null,
      };
      const position: Vector = V.add(root.position, { ...zero, y: height });
      const shape: Shape = {
        id: JSON.stringify([id, "hips", "marker"]), partId: "hips", entryId: id, anchored: false, material: null,
        frame: { position, rotation: root.rotation }, geometry: { kind: "sphere", radius },
        bounds: { min: V.subtract(position, extent), max: V.add(position, extent) },
      };
      return { subject, shapes: [shape] };
    },
  };
}

function read(
  group: IPreparedGroupContacts, plans: IGroupTrack[], filmSecond: number, side?: Reader.IInstant["side"],
): readonly Reader.IGroupContact[] {
  const instant: Reader.IInstant = { filmSecond, side };
  return group.read(instant, plans.map((plan) => plan.sample(instant, group.offsets.get(plan.id))));
}

// The decimal fixture positions and half turn round in binary64. One
// picometre is well below any of the authored metre-scale displacements.
const precision: number = 1e-12;

test("a reversed dependency chain preserves contact order, entry heights and one-sided window ownership", () => {
  const plans: IGroupTrack[] = [actor("c"), actor("a"), actor("b")];
  const result = prepareGroupContacts(snapshot({ ...chain, contacts: [next, pair] }), plans, rigs);
  assert.ok(result.success);
  const group: IPreparedGroupContacts = result.value;
  assert.ok(nclose(group.offsets.get("a")!.x, 0, precision));
  assert.ok(nclose(group.offsets.get("c")!.x, 0.4, precision));
  assert.equal(read(group, plans, 2, "left").length, 0);
  assert.equal(read(group, plans, 7).length, 0);
  for (const contacts of [read(group, plans, 7, "left"), read(group, plans, 2), read(group, plans, 4.5)]) {
    assert.deepEqual(contacts.map(({ contact }) => contact), [0, 1]);
    assert.ok(nclose(contacts[0]!.a.point.x, -5.7, precision));
    assert.ok(nclose(contacts[1]!.b.point.x, -5.9, precision));
    for (const { a, b, gap } of contacts) {
      assert.ok(nclose(gap, 0, precision));
      assert.ok(nclose(a.point.y, 1, precision));
      assert.ok(nclose(b.point.z, 5, precision));
      assert.ok(nclose(V.dot(a.normal, b.normal), -1, precision));
    }
  }
});

test("whole-group clearance catches a third performer crossing the first outside both contact windows", () => {
  const group: Human.IGroupContacts = { ...chain, contacts: [{ ...pair, end: 3 }, { ...next, start: 6 }] };
  // One excursion explicitly names the deepest knot. The other leaves the
  // midpoint to the interval certificate, with both interval ends clear.
  for (const times of [[3, 4.5, 6], [3, 6]]) {
    const plans: IGroupTrack[] = [actor("a"), actor("b"), actor("c", -6, 1, 0, {
      times, speed: 0.4 / 1.5, at: (time) => -0.4 * Math.max(0, 1 - Math.abs(time - 4.5) / 1.5),
    })];
    const result = prepareGroupContacts(snapshot(group), plans, rigs);
    assert.ok(!result.success && result.value);
    const collision = result.errors.find((e) => e.reason.includes("interpenetrate"));
    assert.ok(collision && "axis" in collision && collision.axis === "groupContacts[0]");
    assert.equal(collision.location?.filmTime, 4.5);
    const witness: unknown = collision.value;
    assert.ok(witness && typeof witness === "object" && "first" in witness && "second" in witness &&
      "time" in witness && "distance" in witness && typeof witness.distance === "number");
    assert.equal(witness.time, 4.5);
    assert.ok(nclose(witness.distance, -0.2, precision));
    assert.deepEqual(witness.first, { subject: "a", bone: "hips", shape: '["a","hips","marker"]' });
    assert.deepEqual(witness.second, { subject: "c", bone: "hips", shape: '["c","hips","marker"]' });
    assert.equal(read(result.value, plans, 4.5).length, 0);
    assert.equal(read(result.value, plans, 6)[0]?.contact, 1);
    assert.equal(read(result.value, plans, 3, "left")[0]?.contact, 0);
  }
});

test("authored places stay fixed and a mid-window separation cannot be hidden by touching endpoints", () => {
  const group: Human.IGroupContacts = { members: ["a", "b"], contacts: [pair], material: marker };
  const plans: IGroupTrack[] = [actor("a"), actor("b", -5.8, 1, 180, {
    times: [2, 7], speed: 0.02, at: (time) => 0.02 * Math.max(0, 2.5 - Math.abs(time - 4.5)),
  })];
  const result = prepareGroupContacts(snapshot(group), plans, rigs);
  assert.ok(!result.success && result.value);
  assert.equal(result.errors[0]?.kind, "contact");
  assert.ok(nclose(read(result.value, plans, 4.5)[0]!.gap, 0.05, precision));
  const aligned = prepareGroupContacts(snapshot({ ...group, anchor: "a" }), [actor("a"), actor("b", -6, 1, 0)], rigs);
  assert.ok(!aligned.success && aligned.errors.some((e) => e.reason.includes("normals")));
});

test("horizontal placement refuses height, disconnected and inconsistent constraints", () => {
  const plans: IGroupTrack[] = [actor("a"), actor("b"), actor("c"), actor("d")];
  const inconsistent: Human.IGroupContact = { ...pair, a: { subject: "a", lateral: "right" } };
  const disconnected: Human.IGroupContact = { ...next, b: { subject: "d", lateral: "left" },
    a: { subject: "c", lateral: "right" } };
  const result = prepareGroupContacts(snapshot(
    { ...chain, contacts: [pair, next, inconsistent] },
    { ...chain, members: [...chain.members, "d"], contacts: [pair, disconnected] },
  ), plans, rigs);
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map(({ kind }) => kind), ["contact", "reference"]);
  const unequal = prepareGroupContacts(snapshot(chain), [actor("a"), actor("b", -6, 1.1), actor("c")], rigs);
  assert.ok(!unequal.success && unequal.errors[0]?.reason.includes("height"));
});

test("invalid declarations retain independent findings without sampling a missing material", () => {
  const plans: IGroupTrack[] = [actor("a"), actor("b"), actor("c")];
  const result = prepareGroupContacts(snapshot({
    ...chain, members: ["a", "a", "b", "c"], material: { ...marker, radius: 0 },
    contacts: [{ ...pair, start: 7 }, { ...next, b: { subject: "d", lateral: "left" } }],
  }), plans, rigs);
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map((error) => error.segments.slice(2)), [
    ["material", "radius"], ["members", 1], ["contacts", 0], ["contacts", 1, "b", "subject"], ["members", 3],
  ]);
  const region: Human.IGroupContact = { ...pair, a: { subject: "a", part: "chest", region: "sternum" } };
  const missing = prepareGroupContacts(snapshot({ members: ["a", "b"], contacts: [region] }), plans, rigs);
  assert.ok(!missing.success && missing.errors[0]?.kind === "service");
});

test("the chosen surface rides its rotating carrier and replay never samples a prepared plan", () => {
  const first: IGroupTrack = actor("a");
  const second: IGroupTrack = actor("b", -5.8);
  let visits: number = 0;
  const turning: IGroupTrack = {
    ...first,
    groupMotion: { times: [2, 7], speed: 0, spin: 0, joints: new Map([["hips", Math.PI / 5]]) },
    sample(instant, offset) {
      visits++;
      const row = first.sample(instant, offset);
      const degrees: number = 36 * Math.max(0, 2.5 - Math.abs(instant.filmSecond - 4.5));
      const bones = [...row.subject.bones!];
      bones[Index.hips] = { ...bones[Index.hips]!, localRotation: yaw(degrees), worldRotation: yaw(degrees) };
      return { ...row, subject: { ...row.subject, bones } };
    },
  };
  const result = prepareGroupContacts(snapshot({ members: ["a", "b"], contacts: [pair], material: marker }),
    [turning, second], rigs);
  assert.ok(!result.success && result.value);
  const instant: Reader.IInstant = { filmSecond: 4.5 };
  const rows = [turning.sample(instant), second.sample(instant)];
  const count: number = visits;
  for (let i: number = 0; i < 2; ++i) {
    const touch = result.value.read(instant, rows)[0]!;
    assert.ok(nclose(touch.gap, Math.SQRT2 / 10, precision));
    assert.ok(nclose(touch.a.normal.z, -1, precision));
    assert.ok(nclose(touch.a.point.z, 4.9, precision));
  }
  assert.equal(visits, count);
});

test("a named surface uses its registered normal and a marker cannot replace missing body data", () => {
  const seat: IRig = {
    ...rig,
    sites: new Map([["seat", { bone: "hips", frame: {
      position: { ...zero, x: 0.1 }, rotation: Q.prepareAxisAngle({ ...zero, z: 1 })(-90),
    } }]]),
  };
  const group: Human.IGroupContacts = { members: ["a", "b"], contacts: [{
    ...pair, a: { subject: "a", part: "seat", region: "seat" },
  }] };
  const plans: IGroupTrack[] = [actor("a"), actor("b", -5.8)];
  const result = prepareGroupContacts(snapshot(group), plans, new Map([["a", seat], ["b", rig]]));
  assert.ok(result.success);
  const touch = read(result.value, plans, 3)[0]!;
  assert.ok(nclose(touch.a.normal.x, 1, precision));
  assert.ok(nclose(touch.gap, 0, precision));
  const incomplete: IRig = { ...seat, human: true };
  const mixed = prepareGroupContacts(snapshot({ ...group, contacts: [pair], material: marker }, group),
    plans, new Map([["a", incomplete], ["b", rig]]));
  assert.ok(!mixed.success && mixed.value === null);
  assert.deepEqual(mixed.errors.map((item) => item.segments), [["groupContacts", 1, "members", 0]]);
});

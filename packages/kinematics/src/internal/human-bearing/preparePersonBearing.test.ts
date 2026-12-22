import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as T,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { preparePersonBearing } from "./preparePersonBearing";

const zero = { x: 0, y: 0, z: 0 };
const identity = Q.identity();
const partners = { bearer: "a", borne: "b" };
const key = { rests: "abdomen", on: "sternum", turn: 180, pitch: 0,
  legs: [0, 0, 0], clings: [null, null], holds: [null, null] } as const;

function action(role: keyof typeof partners, turn = key.turn as number): IHumanAction {
  return { row: {
    performer: partners[role], action: role, program: "weight", occurrence: { root: role, path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: ["start", "held", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  }, parts: [{ type: "bearPerson", props: { role, partners, key: { ...key, turn },
    reach: "start", start: "held", end: "release", back: "end" } }] };
}

function fixture() {
  let reads = 0;
  const skeleton = { id: "body", bones: [
    { bone: "hips" as const, parent: null, rest: T.identity(), constraint: null },
  ] };
  const bones = K.indexResolvedBones([{ bone: "hips", worldPosition: zero, worldRotation: identity, localRotation: identity }]);
  const rig: IRig = { parents: new Map(), skeleton, resolve: () => bones, sites: new Map([
    ["abdomen", { bone: "hips", frame: { position: { ...zero, z: 0.125 }, rotation: identity } }],
    ["sternum", { bone: "hips", frame: { position: { ...zero, y: 0.375, z: 0.125 }, rotation: identity } }],
  ]) };
  function actor(id: string): Reader.ISubject {
    return { id, root: { position: id === "a" ? zero : { ...zero, z: 0.5 }, rotation: identity },
      bones, placement: null, clinical: null, motion: null, polygon: null, velocity: zero, angularVelocity: zero,
      frames: [], travel: [], limbs: [], layers: [], coverage: null, surfaces: [], bindings: [] };
  }
  const context: IGoalContext = { rigs: new Map([["a", rig], ["b", rig]]), actors: new Set(["a", "b"]),
    driven: new Map(), props: { declarations: [], sites: new Map() }, declarations: new Map(), terminal: 3,
    base(id) { ++reads; return actor(id); } };
  const contacts: Reader.IContact[] = [];
  return { rig, actor, contacts, reads: () => reads, prepare: (...actions: IHumanAction[]) =>
    preparePersonBearing(actions, context, new Map(), contacts, new Set()) };
}

test("one shared bearing pins opposing regions for arbitrary seeks and restores the entry", () => {
  const f = fixture();
  const prepared = f.prepare(action("borne"), action("bearer"));
  assert.ok(prepared.success);
  const apply = prepared.value.get("b")!;
  for (const t of [1, 2, 1.25, 1.75, 1]) {
    const read = apply({ filmSecond: t }, f.actor("b"));
    assert.ok(read.success);
    const at = Rigid.prepareCompose(read.value.root)(rigSite(f.rig, read.value.bones!, "abdomen")!);
    // Allow one rotation and translation at sub-metre scale.
    assert.ok(vclose(at.position, { x: 0, y: 0.375, z: 0.125 }, 8 * Number.EPSILON));
  }
  assert.deepEqual(apply({ filmSecond: 3 }, f.actor("b")).value.root, f.actor("b").root);
  assert.equal(f.reads(), 2);
  assert.equal(f.contacts.length, 1);
  assert.equal(f.contacts[0]?.start, 0);
  assert.equal(f.contacts[0]?.end, 3);
  assert.deepEqual(f.contacts[0]?.support, { kind: "person", type: "region", region: "sternum", subject: "a" });
});

test("missing, duplicate and contradictory roles refuse before a body is sampled", () => {
  const f = fixture();
  for (const actions of [[action("borne")], [action("bearer")], [action("bearer"), action("borne", 90)],
    [action("borne"), action("bearer"), action("bearer")]])
    assert.ok(!f.prepare(...actions).success);
  assert.equal(f.reads(), 0);
  assert.equal(f.contacts.length, 0);
});

test("a rejected material fit leaves no torso or hand contact on the reader", () => {
  const f = fixture();
  const hold = { ...key, clings: ["shoulderLeft", null] as const };
  function request(role: keyof typeof partners): IHumanAction {
    const row = action(role);
    const part = row.parts[0]!;
    assert.ok(part.type === "bearPerson");
    return { ...row, parts: [{ ...part, props: { ...part.props, key: hold } }] };
  }
  const result = f.prepare(request("borne"), request("bearer"));
  assert.ok(!result.success);
  assert.equal(f.reads(), 2);
  assert.deepEqual(f.contacts, []);
});

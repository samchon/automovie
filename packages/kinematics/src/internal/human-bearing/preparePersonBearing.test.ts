import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as T,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { bearingExit } from "./bearingExit";
import { preparePersonBearing } from "./preparePersonBearing";
import { shareWeight } from "./shareWeight";

const zero: Vector = { x: 0, y: 0, z: 0 };
const identity = Q.identity();
const partners: Bearing.ICouplePartners = { bearer: "a", borne: "b" };
const key: Bearing.ICoupleKey = { rests: "abdomen", on: "sternum", turn: 180, pitch: 0,
  legs: [0, 0, 0], clings: [null, null], holds: [null, null] };
// One rotation and translation at sub-metre scale.
const tolerance: number = 8 * Number.EPSILON;

function action(role: Bearing.CoupleRole, props: Partial<Bearing.ICouple<string>> = {}): IHumanAction {
  const team: Bearing.ICouplePartners = props.partners ?? partners;
  return { row: {
    performer: team[role]!, action: role, program: "weight", occurrence: { root: role, path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: null, events: [],
    instants: ["start", "held", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  }, parts: [{ type: "bearPerson", props: { partners, key, reach: "start", start: "held", end: "release", back: "end", ...props, role } }] };
}

function fixture(actors: readonly string[] = ["a", "b"]) {
  let reads = 0;
  const skeleton = { id: "body", bones: [{ bone: "hips" as const, parent: null, rest: T.identity(), constraint: null }] };
  const bones = K.indexResolvedBones([{ bone: "hips", worldPosition: zero, worldRotation: identity, localRotation: identity }]);
  const rig: IRig = { parents: new Map(), skeleton, resolve: () => bones,
    segments: { segments: [{ bone: "hips", mass: 60, centerOfMass: zero, shapes: [] }] } as unknown as IRig["segments"],
    measures: new Map([["chestBreadth", 0.5], ["chestDepth", 0.5], ["hipHalfWidth", 0.125], ["thighRadius", 0.0625]]),
    sites: new Map([
      ["abdomen", { bone: "hips", frame: { position: { ...zero, z: 0.125 }, rotation: identity } }],
      ["sternum", { bone: "hips", frame: { position: { ...zero, y: 0.375, z: 0.125 }, rotation: identity } }],
    ]) };
  // The first bearer walks one metre a second and the second one keeps beside it.
  const place = (id: string, t: number): Vector => id === "a" ? { ...zero, z: t } : id === "c" ? { x: 1, y: 0, z: t } : { ...zero, z: 0.5 };
  function actor(id: string, t: number): Reader.ISubject {
    return { id, root: { position: place(id, t), rotation: identity },
      bones, placement: null, clinical: null, motion: null, polygon: null, velocity: zero, angularVelocity: zero,
      frames: [], travel: [], limbs: [], layers: [], coverage: null, surfaces: [], bindings: [] };
  }
  const context: IGoalContext = { rigs: new Map(actors.map((id) => [id, rig])), actors: new Set(actors),
    driven: new Map(), props: { declarations: [], sites: new Map() }, declarations: new Map(), terminal: 4,
    base(id, { filmSecond }) { ++reads; return actor(id, filmSecond); } };
  return { rig, bones, actor, reads: () => reads, prepare: (...actions: IHumanAction[]) => preparePersonBearing(actions, context) };
}

test("a borne body rides its region on the walking bearer and stands down clear of it", () => {
  const f = fixture();
  const prepared = f.prepare(action("borne"), action("bearer"));
  assert.deepEqual(prepared.refusals, []);
  const root = prepared.value.roots.get("b")!;
  for (const t of [1, 2, 1.25, 1.75, 1]) {
    const read = root({ filmSecond: t });
    assert.ok(read.success && read.value);
    const at = Rigid.prepareCompose(read.value.root)(rigSite(f.rig, f.bones, "abdomen")!);
    assert.ok(vclose(at.position, { x: 0, y: 0.375, z: t + 0.125 }, tolerance));
  }
  const lifted = root({ filmSecond: 0, side: "right" });
  assert.ok(lifted.success && lifted.value);
  assert.ok(vclose(lifted.value.root.position, f.actor("b", 0).root.position, tolerance));
  // The bearer stands at three metres, and half a depth of each body lies between the two.
  for (const instant of [{ filmSecond: 3, side: "left" }, { filmSecond: 3, side: "right" }, { filmSecond: 4 }] as const) {
    const read = root(instant);
    assert.ok(read.success && read.value);
    assert.ok(vclose(read.value.root.position, { x: 0, y: 0, z: 3.5 }, tolerance));
  }
});

test("the clock leaves the borne body where the reference sets it down", () => {
  const { rig, bones } = fixture();
  const measures = ["a", "b"].flatMap((actor) => [...rig.measures!].map(([name, value]) => ({ actor, name, value })));
  const call = { facts: { measures, stations: [] }, performerBar: () => ({ rig, joints: [], bones }) };
  const place = (): Frame => ({ position: { x: 0, y: 0, z: 3 }, rotation: identity });
  assert.ok(vclose(bearingExit(action("borne"), call, place)!.position, { x: 0, y: 0, z: 3.5 }, tolerance));
  assert.equal(bearingExit(action("bearer"), call, place), undefined);
});

test("the resting region belongs on the bearer's bone, and the bearer states the weight", () => {
  const prepared = fixture().prepare(action("borne", { extra: 5 }), action("bearer", { extra: 5 }));
  assert.deepEqual(prepared.refusals, []);
  const { contacts, terms, loads, unbalanced } = prepared.value;
  const [rest] = contacts;
  assert.deepEqual([rest?.kind, rest?.start, rest?.end], ["bear", 1, 2]);
  assert.deepEqual(rest?.support, { kind: "person", type: "region", region: "sternum", subject: "a" });
  assert.deepEqual(terms?.get(rest!)?.on, { performer: "a", bone: "hips" });
  assert.deepEqual(loads?.get("a"), [{ performer: "b", mass: 65, start: 1, end: 2 }]);
  assert.deepEqual(unbalanced.get("b"), [{ start: 0, end: 3 }]);
});

test("two bearers carry the body midway and take equal parts there", () => {
  const props = { partners: { bearer: "a", borne: "b", second: "c" }, secondKey: key };
  const prepared = fixture(["a", "b", "c"]).prepare(action("borne", props), action("bearer", props), action("second", props));
  assert.deepEqual(prepared.refusals, []);
  const read = prepared.value.roots.get("b")!({ filmSecond: 1 });
  assert.ok(read.success && read.value);
  assert.ok(Math.abs(read.value.root.position.x - 0.5) <= tolerance);
  assert.deepEqual(["a", "c"].map((id) => prepared.value.loads?.get(id)?.[0]?.mass), [30, 30]);
});

test("each support takes the part of the weight that the moments leave it", () => {
  const at = (x: number): Vector => ({ x, y: 0, z: 0 });
  assert.deepEqual(shareWeight(at(1), { points: [at(0), at(4)], heels: null }), { bearers: [0.75, 0.25], floor: 0 });
  assert.deepEqual(shareWeight(at(1), { points: [at(0)], heels: at(4) }), { bearers: [0.75], floor: 0.25 });
  assert.equal(shareWeight(at(1), { points: [at(0), at(0)], heels: null }), null);
});

test("missing, duplicate and contradictory roles refuse before a body is sampled", () => {
  const f = fixture();
  for (const actions of [[action("borne")], [action("bearer")], [action("bearer"), action("borne", { key: { ...key, turn: 90 } })],
    [action("borne"), action("bearer"), action("bearer")]])
    assert.equal(f.prepare(...actions).refusals.length, actions.length);
  assert.equal(f.reads(), 0);
});

test("a coupling that cannot be read refuses both of its bodies and leaves the other coupling", () => {
  const f = fixture(["a", "b", "c", "d"]);
  const other = { partners: { bearer: "c", borne: "d" } };
  const prepared = f.prepare(action("borne", { start: "absent" }), action("bearer"), action("borne", other), action("bearer", other));
  assert.deepEqual(prepared.refusals.map(({ performer, errors }) => [performer, errors[0]?.kind]), [["b", "timing"], ["a", "timing"]]);
  assert.deepEqual([...prepared.value.roots.keys()], ["d"]);
  assert.equal(prepared.value.consumed.size, 2);
});

test("a hold on a region that the body does not have refuses", () => {
  const hold: Bearing.ICoupleKey = { ...key, clings: ["shoulderLeft", null] };
  assert.equal(fixture().prepare(action("borne", { key: hold }), action("bearer", { key: hold })).refusals.length, 2);
});

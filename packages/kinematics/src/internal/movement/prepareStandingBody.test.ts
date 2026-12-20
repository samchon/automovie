import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionMovementLeggedAct as Act,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import { bindEntity } from "./bindEntity";
import { prepareLeggedKeys } from "./prepareLeggedKeys";
import { prepareMovementClock } from "./prepareMovementClock";
import { prepareRoute } from "./prepareRoute";
import { prepareStandingBody } from "./prepareStandingBody";

const subject: Context.IData<Act.ISubject> = {
  model: { type: "reference", target: "supplied-model", id: "rig" },
  start: 10, ground: { type: "plane", height: 2 },
  table: { reference: 1, scaling: "absolute", hysteresis: 0, order: [], gaits: {},
    follow: { fore: 0, hind: 0 },
    limbs: [{ effector: "a", pair: "fore", side: "left" }, { effector: "b", pair: "hind", side: "right" }] },
};
const act = { ...subject, type: "leggedAct" as const, entry: 4, hold: 6, exit: 1 };

function at(x: number, y: number, z: number): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } };
}

function animal(): IAutoMovieEntity {
  const free: IAutoMovieJoint = { type: "spherical", limit: { type: "free" },
    axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } } };
  const entity: IAutoMovieEntity = { id: "rig", profile: null, sites: [], slots: [], effectors: [], bodies: [],
    rig: { id: "rig", bones: [
      { bone: "body", parent: null, rest: at(0, 0, 0), joint: { type: "fixed" } },
      { bone: "ear", parent: "body", rest: at(0, 1, 1), joint: free },
    ] } };
  for (const id of ["a", "b"]) {
    entity.rig.bones.push(
      { bone: id, parent: "body", rest: at(id === "a" ? 1 : -1, 1, 0), joint: free },
      { bone: id + "knee", parent: id, rest: at(0, -0.5, 0.25), joint: free },
    );
    entity.effectors.push({ id, kind: "paw", link: id + "knee", chain: [id, id + "knee"],
      contact: { position: { x: 0, y: -0.5, z: -0.25 }, rotation: Q.identity() } });
  }
  return entity;
}

test("entry transfers lift only the named foot and finish in a translated stand", () => {
  const clock = prepareLeggedKeys({ ...act, program: {
    type: "steps", limbs: ["a", "b"], count: 1, stride: { x: 0, z: 0.25 }, lift: 0.125,
    sequence: [{ limbs: ["a"] }, { limbs: ["b"] }],
  } });
  assert.ok(clock);
  const body = prepareStandingBody(animal(), { ...clock, table: subject.table }, 2);
  assert.ok(body);
  for (const t of [22, 11, 10.5, 10, 11]) {
    const foot = body.frame("effector", "b", t)!.position;
    assert.ok(Math.abs(foot.y - 2) < 1e-12 && Math.abs(foot.z - (t === 22 ? 0.25 : 0)) < 1e-12);
  }
  assert.ok(Math.abs(body.frame("effector", "a", 11)!.position.y - 2.125) < 1e-12);
  assert.equal(body.root!(21).position.z, 0.25);
});

test("the pair clock places the gather, repeated peaks and terminal stand", () => {
  const clock = prepareLeggedKeys({ ...act, program: {
    type: "alternating", count: 2, finish: "second", gather: { posture: "stand" },
    pair: [{ posture: "stand", turns: { ear: [90, 0, 0] } }, { posture: "stand" }],
  } });
  assert.ok(clock);
  const body = prepareStandingBody(animal(), { ...clock, table: subject.table }, 2);
  assert.ok(body);
  for (const t of [14, 18, 12, 16, 20, 21]) {
    const axis = Q.rotateVector(body.frame("link", "ear", t)!.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(axis.z - (t === 14 || t === 18 ? 1 : 0)) < 1e-12);
  }
});

test("relative keys require a resolved trajectory and distinct film instants", () => {
  const spans = { ...subject, type: "leggedSpans", spans: [
    { type: "length", seconds: 2 }, { type: "trajectoryEnd", wait: 1 },
  ], keys: [{ span: 0, share: 0, posture: "stand" }, { span: 1, share: 0.5, posture: "stand" }] } as const;
  assert.equal(prepareLeggedKeys(spans), null);
  assert.equal(prepareLeggedKeys(spans, 11), null);
  assert.equal(prepareLeggedKeys(spans, 17)?.keys[1]?.time, 15);
  assert.equal(prepareLeggedKeys({ ...act, start: 1e20, program: { type: "keyed", keys: [] } }), null);
  const key = { posture: "stand" as const, time: 10 };
  assert.equal(prepareLeggedKeys({ ...subject, type: "leggedPose", keys: [key, key] }), null);
});

test("a hold shake and an absolute link direction keep their own clocks", () => {
  const clock = prepareLeggedKeys({ ...act, hold: 1, program: {
    type: "keyed", keys: [], shakes: [{ links: ["ear"], axis: "x", amplitude: 90, rate: 1, window: "hold" }],
  } });
  assert.ok(clock);
  const body = prepareStandingBody(animal(), { ...clock, table: subject.table }, 2);
  assert.ok(body);
  const y = { x: 0, y: 1, z: 0 };
  // The raised cosine halves the excursion a quarter of the way through.
  for (const t of [15.25, 14.25, 12.25, 14.75, 14, 15])
    assert.ok(Math.abs(Q.rotateVector(body.pose(t).links.ear!, y).z -
      (t === 14.25 ? Math.SQRT1_2 : t === 14.75 ? -Math.SQRT1_2 : 0)) < 1e-12);
  const direct = prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 1, posture: "stand" },
    { time: 2, posture: "stand", directions: { ear: { x: 1, y: 0, z: 0 } } },
  ] }, 2);
  assert.ok(direct);
  direct.pose(2).links.ear!.x = 1;
  assert.ok(Math.abs(Q.rotateVector(direct.pose(3).links.ear!, y).x - 1) < 1e-12);
});

test("flight interpolates the released joints while gravity sets the root height", () => {
  const body = prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 0, posture: "stand" },
    { time: 1, posture: "stand", planted: [], turns: { a: [90, 0, 0] } },
    { time: 2, posture: "stand" },
  ] }, 2);
  assert.ok(body);
  assert.equal(body.pose(1).root.position.y, 2 + 9.80665 / 2);
  assert.ok(Math.abs(Q.rotateVector(body.pose(1).links.a!, { x: 0, y: 1, z: 0 }).z - 1) < 1e-12);
  for (const t of [2, 0, 0.5, 1.5, 1])
    assert.equal(body.root!(t).position.y, body.pose(t).root.position.y);
  assert.equal(prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 0, posture: "stand", planted: [] }, { time: 1, posture: "stand" },
  ] }, 2), null);
});

test("trunk roll compensates at the feet and duplicate shake links are rejected", () => {
  const keys = [{ time: 0, posture: "stand" }, { time: 1, posture: "stand" }] as const;
  const wave = { start: 0, end: 1, links: ["body"], amplitude: 6, rate: 1 };
  const body = prepareStandingBody(animal(), { table: subject.table, keys, shakes: [wave] }, 2);
  assert.ok(body);
  assert.ok(Math.abs(Q.rotateVector(body.root!(0.25).rotation, { x: 1, y: 0, z: 0 }).y -
    Math.sin(Math.PI / 60)) < 1e-12);
  for (const id of ["a", "b"])
    assert.ok(Math.abs(body.frame("effector", id, 0.25)!.position.y - 2) < 1e-12);
  assert.equal(prepareStandingBody(animal(), { table: subject.table, keys,
    shakes: [{ ...wave, links: ["ear", "ear"] }] }, 2), null);
});

test("an unloaded fold leaves the other limb planted", () => {
  const body = prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 0, posture: "stand" },
    { time: 1, posture: "stand", planted: ["b"], bears: { a: 0 }, turns: { a: [90, 0, 0] } },
    { time: 2, posture: "stand" },
  ] }, 2);
  assert.ok(body);
  assert.ok(Math.abs(body.frame("effector", "a", 1)!.position.y - 3) < 1e-12);
  assert.ok(Math.abs(body.frame("effector", "b", 1)!.position.y - 2) < 1e-12);
});

test("an attention window faces the target and restores the authored carriage", () => {
  const body = prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 0, posture: "stand" }, { time: 2, posture: "stand" },
  ], attention: [{ start: 0, end: 2, ease: 0.5, links: ["ear"],
    target: { type: "world", transform: { position: { x: 1, y: 3, z: 1 }, rotation: Q.identity() } } }] }, 2);
  assert.ok(body);
  for (const t of [0, 1, 2, 0.5]) {
    const ray = Q.rotateVector(body.frame("link", "ear", t)!.rotation, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(ray.x - (t === 0 || t === 2 ? 0 : 1)) < 1e-12);
  }
});

test("a turn around the stance transfers feet in successive rounds", () => {
  const body = prepareStandingBody(animal(), { table: {
    ...subject.table, order: ["walk"], gaits: { walk: {
      rows: [{ speed: 1, stride: 1, deviation: 0, stance: 0.5, hindStance: 0.5 }],
      phases: { a: 0, b: 0.5 }, lift: { fore: 0.1, hind: 0.1 }, fold: { fore: 0, hind: 0 },
      bob: 0, nod: { timing: "support", range: 0 },
    } },
  }, keys: [
    { time: 0, posture: "stand" },
    { time: 4, posture: "stand", heading: { about: ["a", "b"], steps: ["a", "b"], degrees: 20, round: 10 } },
    { time: 5, posture: "stand" },
  ] }, 2, undefined, 1);
  assert.ok(body);
  for (const t of [0.5, 2.5, 1.5, 3.5]) {
    const foot = body.frame("effector", "a", t)!.position;
    assert.ok(Math.abs(foot.y - (t % 2 < 1 ? 2.1 : 2)) < 1e-12);
  }
  assert.ok(Math.abs(body.frame("effector", "a", 5)!.position.z + Math.sin(Math.PI / 9)) < 1e-12);
});

test("a muzzle reaches a fixed point without displacing planted feet", () => {
  const rig = animal();
  const joint = rig.rig.bones.find((bone) => bone.bone === "ear")!.joint;
  rig.rig.bones.push({ bone: "nose", parent: "ear", joint, rest: at(0, 0.25, 0.5) });
  rig.effectors.push({ id: "muzzle", kind: "mouth", chain: ["ear", "nose"], link: "nose",
    contact: { position: { x: 0, y: -0.25, z: 0.5 }, rotation: Q.identity() } });
  const body = prepareStandingBody(rig, { table: subject.table, keys: [
    { time: 0, posture: "stand" }, { time: 1, posture: "stand",
      reaches: [{ effector: "muzzle", frame: "world", point: { x: 0, y: 3, z: 1.75 } }] },
  ] }, 2);
  assert.ok(body);
  assert.ok(Math.abs(body.frame("effector", "muzzle", 1)!.position.z - 1.75) < 1e-12);
  assert.ok(Math.abs(body.frame("effector", "a", 1)!.position.z) < 1e-12);
});

test("a keyed shift preserves the contacts and rejects an unreachable target", () => {
  const clock = prepareLeggedKeys({ ...act, program: { type: "keyed", keys: [
    { posture: "stand", share: 0, shift: { x: 0, y: -0.25, z: 0 }, stop: true },
    { posture: "stand", share: 1, shift: { x: 0, y: -0.25, z: 0 }, stop: true },
  ] } });
  assert.ok(clock);
  const body = prepareStandingBody(animal(), { ...clock, table: subject.table }, 2);
  assert.ok(body);
  assert.equal(body.root!(17).position.y, 1.75);
  for (const t of [10, 13, 17, 20.5, 21])
    assert.ok(Math.abs(body.frame("effector", "a", t)!.position.y - 2) < 1e-12);
  assert.throws(() => prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 1, posture: "stand" }, { time: 2, posture: "stand", shift: { x: 0, y: 5, z: 0 } },
  ] }, 2), /Unreachable standing contact/);
});

test("the seated pelvis lands on its moving support and rises without moving the forefoot", () => {
  const rig = animal();
  rig.rig.bones.find((row) => row.bone === "a")!.rest.translation.z = 1;
  rig.effectors.push({ id: "seat", kind: "pelvis", chain: [], link: "body",
    contact: { position: { x: 0, y: 0.2, z: 0 }, rotation: Q.identity() } });
  const route = prepareRoute({ start: { x: 0, z: 0, heading: 0 }, cruise: 1, startSpeed: 1,
    endSpeed: 1, legs: [{ kind: "straight", length: 4 }] });
  assert.ok(route);
  const body = prepareStandingBody(rig, { table: subject.table, keys: [
    { time: 0, posture: "stand", stop: true }, { time: 1, posture: "sit", stop: true },
    { time: 3, posture: "sit", stop: true }, { time: 4, posture: "stand", stop: true },
  ] }, 2, route);
  assert.ok(body);
  for (const t of [1, 3, 2, 0, 4]) {
    const fore = body.frame("effector", "a", t)!.position;
    const pelvis = body.frame("effector", "seat", t)!.position;
    assert.ok(Math.abs(fore.y - 2) < 1e-12 && Math.abs(fore.z - (t + 1)) < 1e-12);
    assert.ok(Math.abs(pelvis.y - (t === 0 || t === 4 ? 2.2 : 2)) < 1e-12);
  }
});

test("skin follows the body at the touch, breathes and recovers without moving a joint", () => {
  const body = prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 0, posture: "stand" }, { time: 2, posture: "stand" },
  ], breath: { ribcage: "body", nostrils: ["nose"], rest: { rate: 30, depth: 0.04 },
    flare: { rate: 30, widen: 0.2 } }, twitches: [{
    at: { type: "world", transform: { position: { x: 1, y: 3, z: 2 }, rotation: Q.identity() } },
    offset: { down: 0.125, forward: -0.25 }, start: 0.5, duration: 1, rise: 0.5, amplitude: 0.01,
  }] }, 2);
  assert.ok(body?.skin);
  assert.deepEqual(body.skin(1).twitches, [{ centre: { x: 1, y: 0.875, z: 1.75 },
    offset: { x: 0, y: -0.125, z: -0.25 }, slide: 0.01 }]);
  assert.equal(body.skin(1).breath!.expansion, 0.04);
  assert.equal(body.skin(1).breath!.widening, 0.2);
  assert.equal(body.skin(1.5).twitches.length, 0);
  assert.deepEqual(body.pose(1).links, body.pose(0).links);
});

test("a placed skin moves independently from physical geometry and previous reads", () => {
  const clock = prepareMovementClock({ ...subject, type: "leggedPose",
    keys: [{ time: 0, posture: "stand" }, { time: 2, posture: "stand" }],
    breath: { ribcage: "body", rest: { rate: 30, depth: 0.125 } },
    twitches: [{ at: { type: "world", transform: { position: { x: 1, y: 2.5, z: 0 }, rotation: Q.identity() } },
      offset: { down: 0.5, forward: 0 }, start: 0, duration: 2, rise: 1, amplitude: 0.0625 }],
  });
  assert.ok(clock);
  const body = bindEntity(clock, animal());
  assert.ok(body?.skin);
  const root = body.pose(0).root;
  const rest = [1, 0, 0, 1, 1, 0, 1, 0, 1];
  const plan = prepareRootTracks({
    id: "actor", root, placement: null, frames: [], velocity: null, angularVelocity: null,
    clinical: null, polygon: null, bones: null, motion: null, layers: [], travel: [], limbs: [], coverage: null,
    bindings: [{ mesh: "coat", part: ["coat"], bind: "fixture", rows: [0, 1, 2], physicalVertices: [0, 1, 2] }],
    surfaces: [{ positions: rest.slice(), indices: [0, 1, 2], normals: [1, 0, 0, 1, 0, 0, 1, 0, 0], uvs: null,
      skin: null, partSkin: { joints: ["body"], binds: [at(0, 0, 0)],
        boneIndices: new Array<number>(12).fill(0), weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] } }],
  }, [{ id: "solid", entryId: "actor", partId: "body", frame: root, anchored: false, material: null,
    geometry: { kind: "sphere", radius: 1 }, bounds: { min: root.position, max: root.position } }],
  [], { start: 0, end: 2 }, [{ body, stop: 2 }]);
  const peak = plan.sample({ filmSecond: 1 });
  const start = plan.sample({ filmSecond: 0 });
  assert.deepEqual(peak.subject.surfaces[0]!.positions.slice(0, 3), [1.125, -0.0625, 0]);
  assert.deepEqual(start.subject.surfaces[0]!.positions, rest);
  assert.deepEqual(peak.shapes, start.shapes);
  assert.deepEqual(body.pose(1), body.pose(0));
  assert.deepEqual(plan.sample({ filmSecond: 2 }).subject.surfaces[0]!.positions, rest);
});

test("a held site reach follows the sampled performer between identical key endpoints", () => {
  const reader = preparePerformanceReader({
    actions: [], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 1 }, ({ filmSecond }) => ({
    success: true, value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: [{ id: "partner", root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
        placement: null, velocity: null, angularVelocity: null, clinical: null, polygon: null, bones: null,
        motion: null, layers: [], travel: [], limbs: [], coverage: null, bindings: [], surfaces: [],
        frames: [{ type: "site", performer: "partner", path: ["palm"],
          world: at(1, 2.1, filmSecond * (1 - filmSecond)) }] }],
    },
  }));
  const body = prepareStandingBody(animal(), { table: subject.table, keys: [0, 1].map((time) => ({
    time, posture: "stand", stop: true, reaches: [{ effector: "a", frame: "world",
      point: { type: "site", entity: "partner", site: "palm" } }],
  })) }, 2, undefined, undefined, () => reader);
  assert.ok(body);
  for (const t of [1, 0.5, 0, 0.75, 0.5]) {
    const point = body.frame("effector", "a", t)!.position;
    assert.ok(Math.abs(point.z - t * (1 - t)) < 1e-12 && Math.abs(point.y - 2.1) < 1e-12);
  }
});

test("a world reach stays fixed during a hold on a moving support", () => {
  const route = prepareRoute({ start: { x: 0, z: 0, heading: 0 }, cruise: 1, startSpeed: 1,
    endSpeed: 1, legs: [{ kind: "straight", length: 0.25 }] });
  assert.ok(route);
  const point = { x: 1, y: 2.1, z: 0.125 };
  const body = prepareStandingBody(animal(), { table: subject.table, keys: [0, 0.25].map((time) => ({
    time, posture: "stand", stop: true, reaches: [{ effector: "a", point, frame: "world" }],
  })) }, 2, route);
  assert.ok(body);
  for (const t of [0.125, 0.25, 0.0625, 0]) {
    const foot = body.frame("effector", "a", t)!.position;
    assert.ok(Math.abs(foot.z - point.z) < 1e-12 && Math.abs(foot.y - point.y) < 1e-12);
  }
});

test("clinical support uses free bending axes while twist remains locked", () => {
  const entity = animal();
  for (const bone of entity.rig.bones) if (bone.joint.type === "spherical")
    bone.joint.limit = { type: "clinical", constraint: {
      flexion: { min: -80, max: 80 }, abduction: { min: -20, max: 20 }, twist: null,
    } };
  const body = prepareStandingBody(entity, { table: subject.table, keys: [
    { time: 0, posture: "stand" }, { time: 1, posture: "stand", shift: { x: 0.1, y: -0.1, z: 0.1 } },
  ] }, 2);
  assert.ok(body);
  for (const t of [1, 0, 0.5, 1]) {
    const foot = body.frame("effector", "a", t)!.position;
    assert.ok(Math.hypot(foot.x - 1, foot.y - 2, foot.z) < 1e-7);
  }
});

test("a folded torso rolls left on its support and rises back to its soles", () => {
  const entity = animal();
  for (const limb of entity.effectors) {
    const bone = entity.rig.bones.find((row) => row.bone === limb.link)!;
    assert.ok(bone.joint.type === "spherical");
    bone.joint.limit = { type: "clinical", constraint: {
      flexion: { min: -120, max: 120 }, abduction: null, twist: null,
    } };
    limb.swingFold = { link: limb.link, direction: 1 };
  }
  entity.bodies.push({ link: "body", parts: ["body"], body: null, shapes: [{
    id: "chest", material: "coat", kind: "box", halfExtents: { x: 1.25, y: 0.5, z: 0.5 },
    transform: { position: { x: 0, y: 1, z: 0 }, rotation: Q.identity() },
  }] });
  const body = prepareStandingBody(entity, { table: subject.table, keys: [
    { time: 0, posture: "stand" }, { time: 1, posture: "lie" },
    { time: 2, posture: "lieLeft" }, { time: 3, posture: "stand" },
  ] }, 2);
  assert.ok(body);
  const flank = body.frame("link", "body", 2)!;
  const support = Q.rotateVector(flank.rotation, { x: 1.25, y: 1, z: 0 });
  assert.ok(Math.abs(flank.position.y + support.y - 2) < 1e-12);
  assert.ok(body.root!(1).position.y < 2);
  assert.equal(body.frame("effector", "a", 3)!.position.y, 2);
});

test("the raised pair follows the pitched trunk while the opposite pair stays planted", () => {
  for (const posture of ["rear", "buck"] as const) {
    const rig = animal();
    rig.rig.bones.find((row) => row.bone === "a")!.rest.translation.z = 1;
    const rear: boolean = posture === "rear";
    const body = prepareStandingBody(rig, { table: subject.table, keys: [
      { time: 0, posture: "stand" }, { time: 1, posture, pitch: rear ? 30 : -30 },
    ] }, 2);
    assert.ok(body);
    assert.ok(Math.abs(body.frame("effector", rear ? "b" : "a", 1)!.position.y - 2) < 1e-12);
    assert.ok(body.frame("effector", rear ? "a" : "b", 1)!.position.y > 2.5);
  }
});

test("a neutral pair of keys cannot hide a shake on a twist-locked joint", () => {
  const entity = animal();
  const ear = entity.rig.bones.find((bone) => bone.bone === "ear")!;
  assert.ok(ear.joint.type === "spherical");
  ear.joint.limit = { type: "clinical", constraint: {
    flexion: { min: -20, max: 20 }, abduction: null, twist: null,
  } };
  const keys = [{ time: 0, posture: "stand" }, { time: 1, posture: "stand" }] as const;
  const shake = { start: 0, end: 1, links: ["ear"], amplitude: 12, rate: 1 };
  assert.equal(prepareStandingBody(entity, { table: subject.table, keys, shakes: [shake] }, 2), null);
  const allowed = prepareStandingBody(entity, { table: subject.table, keys, shakes: [{ ...shake, axis: "x" }] }, 2);
  assert.ok(allowed?.frame("link", "ear", 0.25));
});

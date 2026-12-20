import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionMovementLeggedAct as Act,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLeggedKeys } from "./prepareLeggedKeys";
import { prepareStandingBody } from "./prepareStandingBody";

const subject: Act.ISubject = {
  model: { type: "reference", target: "supplied-model", id: "rig" },
  start: 10, ground: { type: "plane", height: 2 },
  table: { reference: 1, scaling: "absolute", hysteresis: 0, order: [], gaits: {},
    follow: { fore: 0, hind: 0 },
    limbs: [{ effector: "a", pair: "fore", side: "left" }, { effector: "b", pair: "hind", side: "right" }] },
};
const act = { ...subject, type: "leggedAct" as const, entry: 4, hold: 6, exit: 1 };

function animal(): IAutoMovieEntity {
  const free: IAutoMovieJoint = { type: "spherical", limit: { type: "free" },
    axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } } };
  function at(x: number, y: number, z: number): IAutoMovieTransform {
    return { translation: { x, y, z }, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } };
  }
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
  const clock = prepareLeggedKeys({ ...act, program: {
    type: "keyed", keys: [], shakes: [{ links: ["ear"], axis: "x", amplitude: 90, rate: 1, window: "hold" }],
  } });
  assert.ok(clock);
  const body = prepareStandingBody(animal(), { ...clock, table: subject.table }, 2);
  assert.ok(body);
  const y = { x: 0, y: 1, z: 0 };
  for (const t of [20.25, 14.25, 12.25])
    assert.ok(Math.abs(Q.rotateVector(body.pose(t).links.ear!, y).z - (t === 14.25 ? 1 : 0)) < 1e-12);
  const direct = prepareStandingBody(animal(), { table: subject.table, keys: [
    { time: 1, posture: "stand" },
    { time: 2, posture: "stand", directions: { ear: { x: 1, y: 0, z: 0 } } },
  ] }, 2);
  assert.ok(direct);
  direct.pose(2).links.ear!.x = 1;
  assert.ok(Math.abs(Q.rotateVector(direct.pose(3).links.ear!, y).x - 1) < 1e-12);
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

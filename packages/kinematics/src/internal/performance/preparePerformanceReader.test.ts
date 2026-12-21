import type {
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "./preparePerformanceReader";
import { sampleProp } from "./sampleProp";
import { selectWindow } from "./selectWindow";

test("samples include the closing pose and events exclude its boundary", () => {
  const occurrence: IAutoMovieMotionOccurrence = { root: "idle", path: ["wait"], iterations: [] };
  const calls: number[] = [];
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
    events: [0, 1, 2].map((filmSecond) => ({
      performer: "a", anchor: "wait", occurrence, name: "beat", filmSecond,
    })),
  }, { start: 1, end: 2 }, ({ filmSecond }) => {
    calls.push(filmSecond);
    return { success: true, value: { filmSecond, performers: [], shapes: [], flights: [], effects: [], groupContacts: [], inHand: [] } };
  });
  assert.deepEqual(reader.events.map((row) => row.filmSecond), [1]);
  assert.ok(!reader.read({ filmSecond: 1, side: "left" }).success);
  assert.ok(!reader.read({ filmSecond: 2, side: "right" }).success);
  assert.ok(!reader.read({ filmSecond: Infinity }).success);
  const batch: ReturnType<Reader["batch"]> = reader.batch([{ filmSecond: 2 }, { filmSecond: 1 }, { filmSecond: 2 }]);
  assert.deepEqual(calls, [2, 1]);
  assert.deepEqual(batch[0], batch[2]);
  assert.notEqual(batch[0]?.value, batch[2]?.value);
  assert.ok(!reader.soft("missing", { filmSecond: 1 }).success);
});

test("project retained prop points, supported arms and a slack line on the same film clock", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = { position: origin, rotation: { ...origin, w: 1 } };
  const up = { ...origin, y: 1 };
  const subject: Reader.ISubject = {
    id: "a", root: frame, placement: null, frames: [], motion: null, clinical: null, polygon: null, bones: null,
    velocity: origin, angularVelocity: origin, surfaces: [], bindings: [], travel: [], limbs: [],
    layers: [], coverage: null,
  };
  const reader = preparePerformanceReader({
    actions: [], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 1 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [subject], shapes: [], flights: [], effects: [], groupContacts: [], inHand: [],
  } }), undefined, { sites: new Map([["bob", new Map([["socket", { ...frame, position: up }]])]]), declarations: [
    { id: "rod", frame, held: undefined, points: { tip: { point: up, normal: up } }, tethers: [
      { id: "line", from: "tip", to: { prop: "bob", point: "hook" }, length: { kind: "free", metres: 3 } },
    ] },
    { id: "bob", frame: { ...frame, position: { ...origin, x: 2 } }, points: { hook: { point: up, normal: up } } },
    { id: "ball", frame, points: { grip: { point: origin, normal: up } },
      held: { subject: "a", side: "right", site: "grip" } },
  ] });
  const instant = { filmSecond: 0.5 };
  assert.deepEqual(reader.prop("bob", instant).value?.position, { ...origin, x: 2 });
  assert.equal(reader.prop("bob", { filmSecond: -1 }).success, false);
  const missing = reader.prop("missing", instant);
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors[0]?.feasible, { kind: "alternatives", values: ["rod", "bob", "ball"] });
  assert.equal(reader.prop("bob", instant, "hook").success, false);
  const current = reader.read(instant);
  assert.ok(current.success);
  assert.deepEqual(sampleProp(reader, current.value, instant, "bob", "hook"),
    { point: { x: 2, y: 1, z: 0 }, normal: up });
  assert.deepEqual(sampleProp(reader, current.value, instant, "bob", "socket"),
    reader.prop("bob", instant, "socket").value);
  assert.deepEqual(reader.prop("bob", instant, "socket").value, {
    ...frame, position: { x: 2, y: 1, z: 0 },
  });
  assert.deepEqual(reader.bearing("a", instant).value, { leftArm: false, rightArm: true, trunk: false });
  assert.deepEqual(reader.aim("a", { kind: "prop", subject: "bob", point: "hook" }, instant).value,
    { point: { x: 2, y: 1, z: 0 }, normal: up });
  assert.deepEqual(reader.aim("a", { kind: "point", at: up, frame: "world" }, instant).value?.normal.y, -1);
  assert.equal(reader.tether("rod", "line", instant).value?.taut, false);
  assert.equal(reader.tether("rod", "missing", instant).success, false);
  assert.equal(reader.tether("rod", "line", { filmSecond: 1, side: "right" }).success, false);
  assert.deepEqual(reader.fracture({ subject: "bob", hit: "missing", budget: { energy: 1, momentum: up } },
    instant), { success: true, value: null });
});

test("a retained window resolves the requested cast by id at each instant", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const subject: Reader.ISubject = {
    id: "a", root: { position: origin, rotation: { ...origin, w: 1 } }, placement: null,
    frames: [], motion: null, clinical: null, polygon: null, bones: null,
    velocity: origin, angularVelocity: origin, surfaces: [], bindings: [], travel: [], limbs: [],
    layers: [], coverage: null,
  };
  const visitor = { ...subject, id: "b" };
  const reader = preparePerformanceReader({
    actions: [], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 2 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: filmSecond < 1 ? [subject] : filmSecond < 2 ? [subject, visitor] : [visitor, subject],
    shapes: [], flights: [], effects: [], groupContacts: [], inHand: [],
  } }));
  const selected = selectWindow(reader, { performers: ["b", "b"] });
  assert.ok(selected.success);
  assert.equal(selected.value.read({ filmSecond: 0 }).success, false);
  for (const filmSecond of [2, 1, 2]) {
    const sample = selected.value.read({ filmSecond });
    assert.ok(sample.success);
    assert.deepEqual(sample.value.performers.map((row) => row.id), ["b", "b"]);
    assert.notEqual(sample.value.performers[0], sample.value.performers[1]);
  }
});

test("window projections check sides before delegating and sample only once", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const frame = { position: origin, rotation: { ...origin, w: 1 } };
  let calls = 0;
  const history: number[] = [];
  const source = preparePerformanceReader({
    actions: [], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 2 }, ({ filmSecond }) => {
    calls++;
    return { success: true, value: {
      filmSecond, performers: [], shapes: [], flights: [], effects: [], groupContacts: [], inHand: [],
    } };
  }, undefined, { declarations: [{ id: "box", frame, points: {} }], sites: new Map() });
  source.soft = (_, instant) => ({ success: true, value: [instant.filmSecond] });
  source.softRim = () => ({ success: true, value: [origin] });
  source.softLoad = () => ({ success: true, value: origin });
  source.garment = (request) => ({ success: true, value: { ...request, start: 0, end: 2,
    sample(t) { history.push(t); return null; } } });
  const selected = selectWindow(source, { interval: { start: 1, end: 2 } });
  assert.ok(selected.success);
  const reader = selected.value;
  for (const instant of [
    { filmSecond: 0 }, { filmSecond: 1, side: "left" }, { filmSecond: 2, side: "right" },
  ] as const) {
    assert.equal(reader.soft("box", instant).success, false);
    assert.equal(reader.softRim("box", "rim", instant).success, false);
    assert.equal(reader.softLoad("box", "a", "right", instant).success, false);
    assert.equal(reader.propPose("box", instant).success, false);
    assert.equal(reader.prop("box", instant).success, false);
  }
  assert.equal(calls, 0);
  assert.ok(reader.prop("box", { filmSecond: 1 }).success);
  assert.equal(calls, 1);
  assert.ok(reader.soft("box", { filmSecond: 2, side: "left" }).success);
  const garment = reader.garment({ subject: "box", item: "coat", material: "cotton", cut: "straight" });
  assert.ok(garment.success);
  assert.deepEqual([garment.value.start, garment.value.end], [1, 2]);
  for (const t of [0, 1, 2, 3]) garment.value.sample(t);
  assert.deepEqual(history, [1, 2]);
});

test("projected reader resolves demand-added aim sites and inherits carrier props for sampleProp when bones are stripped", () => {
  const origin = { x: 0, y: 0, z: 0 };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const frame = { position: origin, rotation };
  const subject: Reader.ISubject = {
    id: "a", root: frame, placement: null, frames: [], motion: null, clinical: null, polygon: null, bones: null,
    velocity: origin, angularVelocity: origin, surfaces: [], bindings: [], travel: [], limbs: [],
    layers: [], coverage: null,
  };
  const batonCustody: Reader["custody"] = [{
    prop: "baton", carrier: "a", bone: "rightHand", site: "gripRight", moving: false,
    interval: { start: 0, end: 2 },
    frame: { position: { x: 0, y: 0, z: 0.1 }, rotation },
  }];
  const source = preparePerformanceReader({
    actions: [], events: [], cues: [], custody: batonCustody, contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 2 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, performers: [subject], shapes: [], flights: [], effects: [], groupContacts: [], inHand: [],
  } }), undefined, {
    declarations: [{ id: "baton", frame, points: {}, held: { subject: "a", side: "right", site: "handle" } }],
    sites: new Map([["baton", new Map([["tip", { position: { x: 0, y: 0, z: 0.3 }, rotation }]])]]),
    carrier: (id, site) => id === "a" && site === "gripRight"
      ? { position: { x: 0.2, y: 1.1, z: 0.4 }, rotation } : undefined,
  });
  const sternumFrame: Reader.IFrame = {
    performer: "a", type: "site", path: ["sternum"],
    world: { translation: { x: 0, y: 1.35, z: 0.12 }, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
  const projected = preparePerformanceReader({
    ...source,
  }, { start: 0, end: 2 }, (instant) => {
    const base = source.read(instant);
    if (!base.success) return base;
    return {
      success: true,
      value: {
        ...base.value,
        performers: base.value.performers.map((actor) => ({ ...actor, frames: [sternumFrame], bones: null })),
      },
    };
  }, source);

  const instant = { filmSecond: 0.5 };
  assert.equal(source.aim("a", { kind: "self", region: "sternum" }, instant).success, false);
  const aimed = projected.aim("a", { kind: "self", region: "sternum" }, instant);
  assert.ok(aimed.success);
  assert.deepEqual(aimed.value.point, { x: 0, y: 1.35, z: 0.12 });
  assert.equal(projected.aim("a", { kind: "self", region: "crown" }, instant).success, false);

  const sample = projected.read(instant);
  assert.ok(sample.success);
  const tip = sampleProp(projected, sample.value, instant, "baton", "tip");
  assert.ok(tip && "position" in tip);
  assert.ok(Math.abs(tip.position.x - 0.2) < 1e-12);
  assert.ok(Math.abs(tip.position.y - 1.1) < 1e-12);
  assert.ok(Math.abs(tip.position.z - 0.8) < 1e-12);
});

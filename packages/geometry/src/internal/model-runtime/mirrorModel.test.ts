import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import { relationNames } from "../model-relation/relationNames";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { cross, dot, subtract } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { expandModel } from "./expandModel";
import { mirrorModel } from "./mirrorModel";
import { modelReader } from "./modelReader";

const door: IModelInput = {
  id: "doors", family: "doors", name: "doors", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [{ id: "leaf", shape: { type: "box", width: 2, depth: 0.1, height: 3 } }],
  connections: [{ parent: { part: null }, child: { part: "leaf", align: { x: "min" } } }],
  sites: [{ id: "pull", at: { part: "leaf", align: { x: "max" } } }],
  joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: 90 }],
  mirrors: [{ id: "sides", pairs: { leaf: "mate", hinge: "swing", pull: "knob" } }],
  materials: [], images: [], fragments: [], lines: [], physics: { mass: 12, material: "wood" },
};

test("one solid gives two doors and equal turns give reflected handle positions", () => {
  const issues = new ModelIssues();
  let builds: number = 0;
  const record = assembleModel(door, (shape, physical, index) => {
    ++builds;
    return issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]);
  }, issues);
  assert.deepEqual(issues.errors, []);
  assert.equal(builds, 1);
  const { parts, properties } = record.model;
  assert.deepEqual(parts.map(({ id, transform }) => [id, transform!.translation.x]), [["leaf", 1], ["mate", -1]]);
  assert.equal(parts[0]!.geometry, parts[1]!.geometry);
  assert.equal(properties!.centerOfMass.x, 0);
  assert.deepEqual(record.joints.map(({ id, axes }) => [id, axes[0]!.direction.y]), [["hinge", 1], ["swing", -1]]);
  const reader = modelReader(record, { tables: ["pose"], sites: ["pull", "knob"] });
  for (const angle of [0, 35, 90]) {
    const result = reader.read({ type: "pose", state: { hinge: [angle], swing: [angle] } });
    assert.ok(result.success);
    const [a, b] = ["pull", "knob"].map((name) =>
      result.value.affordances.find(({ id }) => id === name)!.frame.translation);
    assert.ok(Math.abs(a!.x + b!.x) <= 1e-12 && Math.abs(a!.z - b!.z) <= 1e-12);
    if (angle === 90) assert.ok(Math.abs(a!.z + 2) <= 1e-12);
  }
});

test("a mirror follows a repeated row through two planes and a stated pair adds no part", () => {
  const record = assembleTestModel({
    ...door, joints: [], sites: [], connections: [],
    repeats: [{ parts: ["leaf"], count: 2, spacing: 4, course: { type: "line", along: "x", align: "min" } }],
    mirrors: [
      { id: "sides", at: -1, pairs: { leaf: "mate" } },
      { id: "ends", across: "z", at: 1, pairs: { mate: "end", leaf: "far" } },
    ],
  });
  const parts = record.model.parts;
  assert.equal(parts.length, 8);
  for (const i of [0, 1]) {
    const at = (name: string) => parts.find(({ id }) => id === name + "-" + i)!.transform!.translation;
    assert.equal(at("mate").x, -2 - at("leaf").x);
    assert.equal(at("end").x, at("mate").x);
    assert.equal(at("end").z, 2);
    assert.equal(at("far").z, 2);
  }
  const stated = assembleTestModel({
    ...door, mirrors: [{ id: "sides", pairs: { pull: "second" } }],
    sites: [...door.sites, { id: "second", at: { part: "leaf" } }],
  });
  assert.equal(stated.model.affordances.length, 3);
  assert.deepEqual(stated.statedRig!.symmetries![0]!.parts,
    [{ from: "pull", to: "second" }, { from: "second", to: "pull" }]);
  assert.deepEqual(stated.statedRig!.symmetries![0]!.values,
    [{ coordinate: { of: "hinge" }, factor: -1, offset: 0 }]);
});

test("uses an intervening plane's image when the first symmetry continues", () => {
  const record = assembleTestModel({
    ...door, joints: [], sites: [],
    mirrors: [
      { id: "sides", pairs: { leaf: "mate" } },
      { id: "ends", across: "z", at: 1, pairs: { leaf: "far" } },
      { id: "sides", pairs: { far: "other" } },
    ],
  });
  assert.equal(record.model.parts.length, 4);
  assert.deepEqual(record.model.parts.find(({ id }) => id === "other")!.transform!.translation,
    { x: -1, y: 0, z: 2 });
});

test("all rides and fits of one plane follow its separated rows exactly once", () => {
  const issues = new ModelIssues();
  const model: IModelInput = {
    ...door,
    parts: ["leaf", "stop", "cap"].map((id) => ({ ...door.parts[0]!, id })),
    joints: [{ ...door.joints[0]!, carries: ["leaf", "stop"] }],
    fits: [{ parts: ["leaf", "stop"], depth: 0.02 }],
    mirrors: [
      door.mirrors![0]!,
      { id: "ends", across: "z", pairs: { cap: "otherCap" } },
      { id: "sides", pairs: { stop: "otherStop" } },
    ],
  };
  const { input } = mirrorModel(expandModel(model, issues), issues);
  assert.deepEqual(issues.errors, []);
  assert.deepEqual(input.joints.map(({ id, carries }) => [id, carries]), [
    ["hinge", ["leaf", "stop"]], ["swing", ["mate", "otherStop"]],
  ]);
  assert.deepEqual(input.fits, [
    { parts: ["leaf", "stop"], depth: 0.02 },
    { parts: ["mate", "otherStop"], depth: 0.02 },
  ]);
});

test("a diagonal linkage follows the same distance after reflection and a change of origin", () => {
  const record = assembleTestModel({
    ...door, sites: [], connections: [],
    origin: { part: null, offset: { x: 2 } },
    parts: ["block", "head"].map((id) => ({ id, shape: { type: "box", width: 1, height: 1, depth: 1 } })),
    joints: [
      { id: "stroke", kind: "slider", at: { part: null }, carries: ["block"], travel: 1 },
      { id: "rise", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["head"] },
    ],
    rig: { couplings: [{
      id: "guide", type: "linkage", leader: { of: "stroke" }, follower: { of: "rise" },
      point: { part: "head", align: { x: "max" } }, against: { part: "block" },
      along: { x: 1, y: 1, z: 0 },
    }] },
    mirrors: [{ id: "sides", at: -1, pairs: {
      block: "otherBlock", head: "otherHead", stroke: "push", rise: "lift", guide: "track",
    } }],
  });
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  for (const travel of [0, 0.375, 1]) {
    const result = reader.read({ type: "state", state: { stroke: [travel], push: [travel] } });
    assert.ok(result.success);
    for (const joint of ["rise", "lift"])
      assert.ok(Math.abs(result.value.state[joint]![0]! - travel) <= 1e-12);
  }
});

test("a reflected tetrahedron retains its volume, outward loops and principal moments", () => {
  const { model } = assembleTestModel({
    ...door, joints: [], sites: [], connections: [],
    parts: [{ id: "block", shape: { type: "convex", points: [
      { x: 1, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 1, y: 3, z: 0 }, { x: 1, y: 0, z: 4 },
    ] } }],
    mirrors: [{ id: "sides", pairs: { block: "other" } }],
  });
  const a = model.cells.get("block")!;
  const b = model.cells.get("other")!;
  assert.equal(b.volume, a.volume);
  assert.ok(Math.abs(b.volume - 4) < 1e-12);
  assert.ok(Math.abs(b.centroid.x + 1.5) < 1e-12);
  assert.deepEqual(b.unit, a.unit);
  assert.equal(model.properties!.centerOfMass.x, 0);
  for (const { loop, normal } of b.hull.faces) {
    const [p, q, r] = loop;
    assert.ok(dot(cross(subtract(q!, p!), subtract(r!, p!)), normal) > 0);
    assert.ok(dot(normal, subtract(b.centroid, p!)) < 0);
  }
});

test("a reflected hold exchanges bounds and turns, and a connection cannot move an image", () => {
  const issues = new ModelIssues();
  const record = assembleModel({
    ...door, connections: [...door.connections, { parent: { part: null }, child: { part: "mate" } }],
    sites: [{ ...door.sites[0]!, holds: {
      x: { type: "bounded", least: -1, most: 2 }, turnZ: { type: "held", value: 30 },
    } }],
  }, (shape, physical) => issues.take(modelForms({ shape, physical }), ["parts"]), issues);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["connections", 1, "child", "part"]]);
  const knob = record.model.affordances.find(({ id }) => id === "knob")!;
  assert.deepEqual(knob.holds, {
    x: { type: "bounded", least: -2, most: 1 }, turnZ: { type: "held", value: -30 },
  });
  assert.equal(knob.rides, "swing");
  assert.equal(knob.frame.translation.x, -2);
});

test("a reflected relation takes the copy number and contact tail of its source", () => {
  const names = relationNames([{
    parts: ["leaf"], sites: door.sites, count: 2, spacing: 4, contactTail: "-handle",
    course: { type: "line", along: "x", align: "min" },
  }], (id) => id !== "end-0", [
    { id: "sides", pairs: { leaf: "mate", pull: "knob" } },
    { id: "ends", pairs: { mate: "end", knob: "grab" } },
  ]);
  assert.deepEqual(names("end").map(({ thing }) => thing), ["end-1"]);
  assert.deepEqual(names({ site: "grab" }).map(({ thing }) => thing),
    [{ site: "grab0-handle" }, { site: "grab1-handle" }]);
});

test("a reflected latch names the second joint and keeps the common release", () => {
  const { statedRig } = assembleTestModel({
    ...door,
    rig: { couplings: [{
      id: "catch", type: "latch", locked: { of: "hinge" }, by: { of: "release" }, free: { least: 5, most: 8 },
    }] },
    joints: [...door.joints, { id: "release", kind: "hinge", carries: [], at: { part: null }, travel: 8 }],
    mirrors: [{ id: "sides", pairs: { leaf: "mate", hinge: "swing", pull: "knob", catch: "bolt" } }],
  });
  assert.deepEqual(statedRig!.couplings![1], {
    id: "bolt", type: "latch", locked: { of: "swing" }, by: { of: "release" }, free: { least: 5, most: 8 },
  });
});

test("a missing mirror source names its pair without dropping the declared side", () => {
  const issues = new ModelIssues();
  const record = assembleModel({ ...door, mirrors: [{ id: "sides", pairs: { absent: "mate" } }] },
    (shape, physical) => issues.take(modelForms({ shape, physical }), ["parts"]), issues);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["mirrors", 0, "pairs", "absent"]]);
  assert.deepEqual(record.model.parts.map(({ id }) => id), ["leaf"]);
});

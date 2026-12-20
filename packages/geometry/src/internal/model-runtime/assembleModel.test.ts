import type { IAutoMovieModelReader, IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { serialize } from "node:v8";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { identity } from "../rigid-transforms/transform/identity";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { assembleModel } from "./assembleModel";
import { modelProduct } from "./modelProduct";
import { modelReader } from "./modelReader";

const panel: IModelInput = {
  id: "panel", family: "door", name: "door", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [{ id: "leaf", shape: { type: "box", width: 2, depth: 1, height: 3 } }],
  connections: [{ parent: { part: null }, child: { part: "leaf", align: { x: "min" } } }],
  sites: [{ id: "pull", kind: "handle", at: { part: "leaf", align: { x: "max" } } }],
  joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: 90 }],
  materials: [], images: [], fragments: [], lines: [], physics: { mass: 12, material: "wood" },
};

function compile(input: IModelInput): IModelRecord {
  return assembleModel(input, (shape: IAutoMovieModelShape, physical: boolean): readonly IModelForm[] => {
    const result: ReturnType<typeof modelForms> = modelForms({ shape, physical });
    assert.ok(result.success);
    return result.value;
  }, (value: unknown): string => "sha256:" + createHash("sha256").update(serialize(value)).digest("hex"));
}

test("a hinged panel includes the parallel axis term and the pull site's lever arm", (): void => {
  const record: IModelRecord = compile(panel);
  assert.deepEqual(record.model.properties?.centerOfMass, { x: 1, y: 0, z: 0 });
  assert.deepEqual(modelProduct(record, { type: "jointResistance", joint: "hinge", channel: "travel",
    site: "pull", force: 5 }), { inertia: 17, frictionTorque: 10 });
  assert.deepEqual(modelProduct(record, { type: "drivenParts" }), { hinge: ["leaf"] });
  assert.deepEqual(modelProduct(record, { type: "fixedParts" }), []);
  assert.equal(modelProduct(record, { type: "acoustic" }), "wood");
});

test("a directed comparison measures the posed pull arm and rejects a vanished projection", (): void => {
  const reader = modelReader(compile(panel), { tables: ["direction"], sites: ["hinge", "pull"] });
  const [angle, parallel] = reader.batch([
    { type: "direction", state: { hinge: [45] }, from: "x",
      to: { from: { site: "hinge" }, to: { site: "pull" } }, around: "y" },
    { type: "direction", state: {}, from: "x", to: "y", around: "x" },
  ]);
  assert.ok(angle.success && Math.abs(angle.value.angleDegrees! - 45) < 1e-12);
  assert.ok(!parallel.success);
});

test("batch support uses a tilted panel axis and isolates refused and mutable reads", (): void => {
  const reader: IAutoMovieModelReader = modelReader(compile(panel), {
    tables: ["pose", "site", "extent"], sites: ["pull"],
  });
  const state: IAutoMovieModelReader.IState = { hinge: [45] };
  const [pose, bad, span, site] = reader.batch([
    { type: "pose", state },
    { type: "pose", state: { hinge: [91] } },
    { type: "extent", state, parts: ["leaf"], along: { x: Math.SQRT1_2, y: 0, z: -Math.SQRT1_2 } },
    { type: "site", state, id: "pull", placement: identity() },
  ]);
  assert.ok(pose.success && !bad.success && span.success && site.success);
  assert.ok(Math.abs(span.value.min) < 1e-14 && Math.abs(span.value.max - 2) < 1e-14);
  assert.ok(Math.abs(site.value.frame.translation.z + Math.SQRT2) < 1e-14);
  pose.value.parts[0]!.transform!.translation.x = 100;
  const next = reader.read({ type: "pose", state });
  assert.ok(next.success && Math.abs(next.value.parts[0]!.transform!.translation.x - Math.SQRT1_2) < 1e-14);
  assert.ok(!reader.read({ type: "state", state }).success);
  assert.ok(!reader.read({ type: "pose", state: { hinge: [NaN] } }).success);
});

test("a missing group member cannot silently transfer its weight to a surviving part", (): void => {
  assert.throws(() => compile({ ...panel, physics: {
    material: "wood", mass: 12, shares: [{ parts: ["leaf", "absent"], mass: 12 }],
  } }), /distinct declared parts/);
  assert.throws(() => compile({ ...panel, physics: { material: "wood", mass: Number.MAX_VALUE },
    connections: [{ child: { part: "leaf" }, parent: { part: null, offset: { x: 2 } } }],
  }), /first moment/);
});

import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance, IAutoMovieModelLine, IAutoMovieModelPart,
  IAutoMovieModelReader, IAutoMovieModelShape, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { assembleModel } from "../model-runtime/assembleModel";
import { modelAttempt } from "../model-runtime/modelAttempt";
import { modelReader } from "../model-runtime/modelReader";
import { axis, identity } from "../rigid-transforms/transform";
import { digestTestContent } from "../test/model/digestTestContent";
import { prepareLines } from "./prepareLines";

// A 3-4-5 triangle with a grip a quarter of the hypotenuse beyond the origin.
const rein: IAutoMovieModelLine = {
  id: "rein", from: { part: null, contact: "hand", overhang: 1.25 },
  to: { part: "bit" }, radius: 0.02, length: 6.25, share: 0,
};
const state: IAutoMovieModelReader.IState = { slide: [3] };
const along: IAutoMovieVector3 = { x: 0.6, y: 0.8, z: 0 };
const start: IAutoMovieVector3 = { x: -0.75, y: -1, z: 0 };
const finish: IAutoMovieVector3 = { x: 3, y: 4, z: 0 };

function compile(lines: readonly IAutoMovieModelLine[]): IModelRecord {
  return assembleModel({
    id: "rig", name: "rig", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} },
    parts: [{ id: "bit", shape: { type: "box", width: 1, depth: 1, height: 1 } }],
    connections: [{ child: { part: "bit" }, parent: { part: null, offset: { y: 4 } } }],
    joints: [{ id: "slide", kind: "slider", at: { part: null }, carries: ["bit"], travel: 3 }],
    sites: [
      { id: "hand", kind: "rein", symmetry: "round", at: { part: null }, length: 2.5 },
      { id: "nock", kind: "socket", at: { part: "bit" } },
    ],
    physics: { mass: 8, material: "wood" }, entity: { effectors: [] },
    lines, materials: [], images: [], fragments: [],
  }, (shape: IAutoMovieModelShape, physical: boolean): readonly IModelForm[] => {
    const result = modelForms({ shape, physical });
    assert.ok(result.success);
    return result.value;
  }, digestTestContent);
}

function cylinder(parts: readonly IAutoMovieModelPart[], id: string, height: number,
  center: IAutoMovieVector3, direction: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((p) => p.id === id);
  assert.ok(part?.transform && part.geometry.type === "primitive" && part.geometry.shape.type === "cylinder");
  assert.ok(nclose(part.geometry.shape.height, height, 1e-12));
  assert.ok(vclose(part.transform.translation, center, 1e-12));
  assert.ok(vclose(axis(part.transform, "y"), direction, 1e-12));
}

test("a moving bit changes the grip, span, extent and drawn caps together", (): void => {
  const record: IModelRecord = compile([rein]);
  const reader: IAutoMovieModelReader = modelReader(record, {
    tables: ["span", "pose", "site", "extent", "mesh", "entityPose"], sites: ["hand"],
  });
  const root = { position: { x: 8, y: 0, z: 0 }, rotation: identity().rotation };
  const [before, held, span, pose, extent, motion, mesh, rest, missing] = reader.batch([
    { type: "mesh", part: "rein", state: {} },
    { type: "site", id: "hand", placement: identity(), state, u: 0 },
    { type: "span", line: "rein", state },
    { type: "pose", state },
    { type: "extent", parts: ["rein"], along, state },
    { type: "entityPose", pose: { root, travels: { slide: 3 }, links: {} } },
    { type: "mesh", part: "rein", state },
    { type: "span", line: "rein", state: {} },
    { type: "extent", parts: ["rein"], along, state, geometry: "solids" },
  ]);
  assert.ok(before.success && held.success && span.success && pose.success && extent.success);
  assert.ok(motion.success && mesh.success && rest.success && !missing.success);
  assert.ok(vclose(held.value.frame.translation, start, 1e-12));
  assert.ok(vclose(axis(held.value.frame, "x"), along, 1e-12));
  assert.ok(vclose(span.value.span.from, start, 1e-12));
  assert.ok(vclose(span.value.span.to, finish, 1e-12));
  assert.ok(nclose(span.value.span.length, 6.25, 1e-12) && !span.value.span.slack);
  assert.ok(nclose(rest.value.span.length, 5.25, 1e-12) && rest.value.span.slack);
  assert.ok(nclose(extent.value.min, -1.25, 1e-12) && nclose(extent.value.max, 5, 1e-12));
  assert.ok(vclose(motion.value.placement.translation, root.position, 1e-12));
  for (const parts of [motion.value.parts, pose.value.parts])
    cylinder(parts, "rein", 6.25, { x: 1.125, y: 1.5, z: 0 }, along);
  const vertices: ArrayLike<number> = mesh.value.mesh.positions;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let i: number = 0; i < vertices.length; i += 3) {
    const station: number = vertices[i]! * 0.6 + vertices[i + 1]! * 0.8;
    low = Math.min(low, station);
    high = Math.max(high, station);
  }
  assert.ok(nclose(low, -1.25, 1e-12) && nclose(high, 5, 1e-12));
});

test("two strings meet at a moving nock without rotating it or assuming a rest length", (): void => {
  const record: IModelRecord = compile([0, 8].map((y: number): IAutoMovieModelLine => ({
    id: y ? "upper" : "lower", from: { part: null, offset: { y } },
    to: { part: "bit", contact: "nock" }, radius: 0.02, share: 0,
  })));
  const reader: IAutoMovieModelReader = modelReader(record, {
    tables: ["span", "pose", "entityPose", "site"], sites: ["nock"],
  });
  const [upper, lower, pose, nock, motion] = reader.batch([
    { type: "span", line: "upper", state }, { type: "span", line: "lower", state },
    { type: "pose", state }, { type: "site", id: "nock", state, placement: identity() },
    { type: "entityPose", pose: {
      root: { position: identity().translation, rotation: identity().rotation }, travels: { slide: 3 }, links: {},
    } },
  ]);
  assert.ok(upper.success && lower.success && pose.success && nock.success && motion.success);
  for (const { span } of [upper.value, lower.value]) {
    assert.ok(vclose(span.to, finish, 1e-12));
    assert.ok(nclose(span.length, 5, 1e-12) && !span.slack);
  }
  assert.ok(vclose(axis(nock.value.frame, "x"), { x: 1, y: 0, z: 0 }, 1e-12));
  for (const parts of [pose.value.parts, motion.value.parts]) {
    cylinder(parts, "lower", 5, { x: 1.5, y: 2, z: 0 }, along);
    cylinder(parts, "upper", 5, { x: 1.5, y: 6, z: 0 }, { x: 0.6, y: -0.8, z: 0 });
  }
});

test("a new grip placement changes both tails but preserves the measured rest mass", (): void => {
  const record: IModelRecord = compile([{ ...rein, share: 0.25,
    to: { part: "bit", contact: "nock", overhang: 0.5 } }]);
  const reader: IAutoMovieModelReader = modelReader(record, { tables: ["repose"], sites: [] });
  const [moved, direct, coincident] = reader.batch([
    { type: "repose", contacts: { hand: { ...identity(), translation: finish } } },
    { type: "repose", contacts: {}, transforms: { rein: identity() } },
    { type: "repose", contacts: { nock: identity() } },
  ]);
  assert.ok(moved.success && !direct.success && !coincident.success);
  const left: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  cylinder(moved.value.model.parts, "rein", 4.75, { x: 1.875, y: 4, z: 0 }, left);
  for (const site of moved.value.model.affordances)
    if (site.id === "hand" || site.id === "nock") assert.ok(vclose(axis(site.frame, "x"), left, 1e-12));
  assert.ok(nclose(moved.value.model.masses.rein!, 2, 1e-12));
  assert.ok(nclose(moved.value.model.properties!.mass, 8, 1e-12));
});

test("a slider base stays fixed while its carried socket travels", (): void => {
  const record: IModelRecord = compile([{
    id: "cord", from: { part: null, contact: "slide" }, to: { part: "bit", contact: "nock" },
    radius: 0.02, share: 0,
  }]);
  const reader: IAutoMovieModelReader = modelReader(record, { tables: ["pose", "entityPose"], sites: [] });
  const [pose, motion] = reader.batch([
    { type: "pose", state },
    { type: "entityPose", pose: {
      root: { position: identity().translation, rotation: identity().rotation }, travels: { slide: 3 }, links: {},
    } },
  ]);
  assert.ok(pose.success && motion.success);
  for (const parts of [pose.value.parts, motion.value.parts])
    cylinder(parts, "cord", 5, { x: 1.5, y: 2, z: 0 }, along);
});

test("a span moves only its anchors and a full pose shares those same reads", (): void => {
  const { model } = compile([rein]);
  let parts: number = 0;
  let sites: number = 0;
  const pose = prepareLines(model.spans, model.parts, model.affordances)(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => { parts++; return part; },
    (site: IAutoMovieAffordance): IAutoMovieAffordance => { sites++; return site; },
  );
  for (let i: number = 0; i < 2; ++i) assert.ok(nclose(pose.span(model.spans[0]!).length, 5.25, 1e-12));
  assert.equal(parts, 1);
  assert.equal(sites, 1);
  cylinder(pose.parts, "rein", 5.25, { x: 0, y: 1.375, z: 0 }, { x: 0, y: 1, z: 0 });
  assert.ok(vclose(axis(pose.affordances.find((s) => s.id === "hand")!.frame, "x"), { x: 0, y: 1, z: 0 }, 1e-12));
  assert.equal(parts, 1);
  assert.equal(sites, model.affordances.length);
});

test("a flat line keeps its width where its first end carries it, square to the line", (): void => {
  const record: IModelRecord = assembleModel({
    id: "rig", name: "rig", family: "case", dimensions: {}, stands: false,
    provenance: { bands: {}, models: {}, figures: {}, units: {} }, sites: [],
    // The arm's own X lies along the model's -Z, and it turns about Y.
    connections: [{ parent: { part: null, turn: { y: 90 } }, child: { part: "arm" } }],
    parts: [{ id: "arm", shape: { type: "box", width: 1, depth: 1, height: 1 }, density: 0 }],
    joints: [{ id: "turn", kind: "hinge", at: { part: null }, carries: ["arm"], travel: 90 }],
    physics: { mass: 1, material: "leather" }, entity: { effectors: [] }, materials: [], images: [], fragments: [],
    lines: ["part", "model"].map((axes): IAutoMovieModelLine => ({
      id: axes, from: { part: "arm", ...(axes === "model" && { axes }) }, to: { part: null, offset: { y: 4 } },
      // The width leans half along the line and is laid square to it.
      section: { width: 0.05, thickness: 0.002, across: { x: 1, y: 1, z: 0 } },
    })),
  }, (shape: IAutoMovieModelShape, physical: boolean): readonly IModelForm[] => {
    const result = modelForms({ shape, physical });
    assert.ok(result.success);
    return result.value;
  }, digestTestContent);
  // Both straps weigh the same, a rectangle four metres long.
  assert.ok(nclose(record.model.masses.part!, 0.5, 1e-12) && nclose(record.model.masses.model!, 0.5, 1e-12));
  const reader: IAutoMovieModelReader = modelReader(record, { tables: ["pose"], sites: [] });
  for (const [turn, widths] of [
    [0, { part: { x: 0, y: 0, z: -1 }, model: { x: 1, y: 0, z: 0 } }],
    [90, { part: { x: -1, y: 0, z: 0 }, model: { x: 0, y: 0, z: -1 } }],
  ] as const) {
    const pose = reader.read({ type: "pose", state: { turn: [turn] } });
    assert.ok(pose.success);
    for (const id of ["part", "model"] as const) {
      const strap: IAutoMovieModelPart = pose.value.parts.find((part) => part.id === id)!;
      assert.deepEqual(strap.geometry, { type: "primitive", shape: { type: "box", width: 0.05, height: 4, depth: 0.002 } });
      assert.ok(vclose(axis(strap.transform!, "x"), widths[id], 1e-12));
      assert.ok(vclose(axis(strap.transform!, "y"), { x: 0, y: 1, z: 0 }, 1e-12));
    }
  }
  const flat = (across: IAutoMovieVector3, radius?: number): IAutoMovieModelLine => ({
    id: "strap", from: { part: null }, to: { part: "bit" }, ...(radius !== undefined && { radius }),
    section: { width: 0.05, thickness: 0.002, across },
  });
  for (const [line, reason] of [
    [flat({ x: 0, y: 2, z: 0 }), /width of line strap lies along the line/],
    [flat({ x: 1, y: 0, z: 0 }, 0.01), /needs a radius or a section/],
  ] as const) {
    const refused = modelAttempt("model.assembly", () => compile([line]));
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, reason);
  }
});

test("the measured matter of a line reaches the compiled line and changes nothing that is drawn", (): void => {
  const matter: IAutoMovieModelLine.IMatter = { stretch: null, bend: 0.002, twist: 0, damping: 0.1, source: "test" };
  const [plain, measured] = [compile([rein]), compile([{ ...rein, matter }])];
  assert.deepEqual(plain.model.spans.map((line) => line.matter), [null]);
  assert.deepEqual(measured.model.spans, [{ ...plain.model.spans[0]!, matter }]);
  assert.deepEqual([measured.model.parts, measured.model.masses], [plain.model.parts, plain.model.masses]);
  assert.notEqual(measured.key, plain.key);
  for (const wrong of [{ stretch: 0 }, { bend: -1 }, { twist: -1 }, { damping: -1 }]) {
    const refused = modelAttempt("model.assembly", () => compile([{ ...rein, matter: { ...matter, ...wrong } }]));
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map((error) => error.segments), [["lines", 0]]);
  }
  // How closely its pieces follow the hanging curve is stated for a line that can hang.
  const hanging: IAutoMovieModelLine = { ...rein, matter, length: 5 };
  const [loose, close] = [compile([hanging]), compile([{ ...hanging, deviation: 0.001 }])];
  assert.deepEqual(close.model.spans, [{ ...loose.model.spans[0]!, deviation: 0.001 }]);
  assert.deepEqual([close.model.parts, close.model.masses], [loose.model.parts, loose.model.masses]);
  assert.notEqual(close.key, loose.key);
  for (const wrong of [{ ...hanging, deviation: 0 }, { ...hanging, matter: undefined, deviation: 0.001 }, { ...hanging, length: undefined, deviation: 0.001 }]) {
    const refused = modelAttempt("model.assembly", () => compile([wrong]));
    assert.ok(!refused.success);
    assert.match(refused.errors[0]!.reason, /deviation of line/);
  }
});

test("missing, negative and unrepresentable line inputs report their own source rows", (): void => {
  const failure = modelAttempt("model.assembly", () => compile([
    { ...rein, id: "missing", from: { part: null, contact: "absent" } },
    { ...rein, id: "negative", from: { ...rein.from, overhang: -1 } },
    { ...rein, id: "collapsed", from: { part: "bit", contact: "nock" } },
    { ...rein, id: "overflow", from: { ...rein.from, overhang: Number.MAX_VALUE },
      to: { part: "bit", contact: "nock", overhang: Number.MAX_VALUE } },
  ]));
  assert.ok(!failure.success);
  assert.deepEqual(failure.errors.map((error) => error.segments),
    [["lines", 0], ["lines", 1], ["lines", 2], ["lines", 3]]);
});

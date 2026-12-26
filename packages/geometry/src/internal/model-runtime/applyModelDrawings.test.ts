import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelForms } from "../model-form/modelForms";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { bindModel } from "./bindModel";
import { modelReader } from "./modelReader";
import { modelResult } from "./modelResult";

const panel: IModelInput = {
  id: "door", family: "panel", name: "door", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [{ id: "leaf", features: { face: 0 }, shape: { type: "box", width: 2, depth: 0.2, height: 3 } }],
  connections: [{ parent: { part: null, offset: { x: 4 } }, child: { part: "leaf", align: { x: "min" } } }],
  sites: [{ id: "pull", at: { part: "leaf", align: { x: "max" } } }],
  joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: 90 }],
  materials: [], images: [], fragments: [], lines: [], physics: { mass: 12, material: "wood" },
};
const bevel: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 2, height: 3, depth: 0.2, inset: 0.02 };

function compile(input: IModelInput) {
  return modelResult("model.assembly", (issues) => assembleModel(input, (shape, physical) =>
    issues.take(modelForms({ shape, physical })), digestTestContent, issues));
}

test("a named feature moves once and changes only the display and publication key", () => {
  const original = assembleTestModel(panel);
  assert.deepEqual(assembleTestModel({ ...panel, drawings: [] }), original);
  const input: IModelInput = { ...panel, drawings: [{ part: { path: ["leaf"], feature: "face" }, form: bevel }] };
  const detailed = assembleTestModel(input);
  assert.notEqual(detailed.key, original.key);
  assert.deepEqual(assembleTestModel(input), detailed);
  assert.deepEqual(detailed.moments, original.moments);
  assert.deepEqual(detailed.model.masses, original.model.masses);
  assert.deepEqual(detailed.model.properties, original.model.properties);
  assert.deepEqual(detailed.model.cells, original.model.cells);
  assert.deepEqual(detailed.solids, original.solids);
  assert.deepEqual(detailed.joints, original.joints);
  assert.deepEqual(detailed.features, original.features);
  assert.deepEqual(detailed.sites, original.sites);
  assert.deepEqual(detailed.scene.parts, detailed.model.parts);
  assert.deepEqual(detailed.model.parts[0]!.transform, original.model.parts[0]!.transform);
  const readers = [original, detailed].map((record) => modelReader(record, { tables: ["solids", "mesh"], sites: [] }));
  for (const angle of [0, 45, 90]) {
    const [low, high] = readers.map((reader) => reader.read({ type: "solids", state: { hinge: [angle] } }));
    assert.ok(low?.success && high?.success);
    assert.deepEqual(low.value, high.value);
  }
  const result = readers[1]!.read({ type: "mesh", state: {}, part: "leaf" });
  assert.ok(result.success);
  const xs = Array.from(result.value.mesh.positions).filter((_, i) => i % 3 === 0);
  assert.ok(Math.abs(Math.min(...xs) - 4) <= 1e-12 && Math.abs(Math.max(...xs) - 6) <= 1e-12);
});

test("the binder preserves selection, source ordinals and length units", () => {
  const fields: Record<string, unknown> = {
    ...panel, draw: { family: "panel" },
    drawings: [
      { part: "leaf", form: { ...bevel, inset: { dimension: "mass" } }, when: { axis: "cut", option: "plain" } },
      { part: "leaf", form: { ...bevel, inset: { dimension: "mass" } } },
      { part: "leaf", form: { ...bevel, width: { dimension: "width" } } },
    ],
  };
  const member = {
    id: "door",
    field: (name: string) => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
  } as unknown as IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
  const issues = new ModelIssues();
  const input = bindModel({} as IAutoMovieCompilerQueryContext, member, [], {
    dimensions: { width: 2, mass: 12 },
    provenance: { models: { cut: "edge" }, units: { width: "m", mass: "kg" }, bands: {}, figures: {} },
  }, () => assert.fail("local dimensions only"), issues);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["drawings", 1, "form", "inset"]]);
  assert.match(issues.errors[0]!.reason, /Expected m.*kg/);
  assert.deepEqual(input.indices?.drawings, [2]);
  assert.deepEqual(assembleTestModel(input).model.parts,
    assembleTestModel({ ...panel, drawings: [{ part: "leaf", form: bevel }] }).model.parts);
});

test("reports absent, malformed and duplicate targets independently and keeps usable surfaces", () => {
  const result = compile({ ...panel, drawings: [
    { part: "absent", form: bevel },
    { part: { path: ["leaf"], feature: "lost" }, form: bevel },
    { part: "leaf", form: { ...bevel, inset: 1 } },
    { part: "leaf", form: bevel },
    { part: { path: ["leaf"], feature: 0 }, form: bevel },
  ] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["reference", "drawings", 0, "part"], ["reference", "drawings", 1, "part"],
    ["range", "drawings", 2, "form"], ["duplicate", "drawings", 4, "part"],
  ]);
  assert.equal(result.value.model.parts[0]!.geometry.type, "mesh");
  assert.deepEqual(result.value.solids, assembleTestModel(panel).solids);
});

test("one template drawing follows every copy or only its selected end", () => {
  const base: IModelInput = {
    ...panel, physics: null, joints: [], sites: [], connections: [],
    repeats: [{ parts: ["leaf"], count: 3, spacing: 3, course: { type: "line", along: "x", align: "min" } }],
  };
  const all = assembleTestModel({ ...base, drawings: [{ part: "leaf", form: bevel }] });
  const last = assembleTestModel({ ...base, drawings: [{ part: "leaf", form: bevel, copy: "last" }] });
  assert.deepEqual(all.model.parts.map((part) => part.geometry.type), ["mesh", "mesh", "mesh"]);
  const original = assembleTestModel(base);
  assert.deepEqual(last.model.parts.slice(0, 2), original.model.parts.slice(0, 2));
  assert.deepEqual(last.model.parts[2], all.model.parts[2]);
  assert.deepEqual(all.model.parts.map((p) => p.transform), last.model.parts.map((p) => p.transform));
});

test("a multi-cell loft requires a feature and preserves its sibling and physical cells", () => {
  const input: IModelInput = {
    ...panel, joints: [], sites: [], connections: [],
    parts: [{ id: "post", features: { cap: 1 }, shape: {
      type: "loft", outer: [-1, 0, 1].map((y) => [
        { x: -1, y, z: -1 }, { x: 1, y, z: -1 }, { x: 1, y, z: 1 }, { x: -1, y, z: 1 },
      ]),
    } }],
  };
  const original = assembleTestModel(input);
  const result = compile({ ...input, drawings: [
    { part: "post", form: bevel },
    { part: { path: ["post"], feature: "cap" }, form: bevel },
  ] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["unsupported", "drawings", 0, "part"],
  ]);
  assert.deepEqual(result.value.features, original.features);
  assert.deepEqual(result.value.model.cells, original.model.cells);
  assert.deepEqual(result.value.moments, original.moments);
  assert.deepEqual(result.value.solids, original.solids);
  assert.deepEqual(result.value.model.parts[0], original.model.parts[0]);
  assert.notDeepEqual(result.value.model.parts[1]!.geometry, original.model.parts[1]!.geometry);
});

test("weighted surfaces keep their original skin and bind frames", () => {
  const input: IModelInput = { ...panel, connections: [], joints: [], sites: [], parts: [
    { id: "coat", shape: { type: "skin", tubes: [{ type: "chain", sides: 8,
      bars: [{ part: "bar", across: 0.2, along: 0.3 }] }] } },
    { id: "bar", shape: { type: "strut", radius: 0.1, from: { part: null },
      to: { part: null, offset: { y: 3 } } } },
  ] };
  const result = compile({ ...input, drawings: [{ part: "coat", form: bevel }] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind }) => kind), ["unsupported"]);
  assert.deepEqual(result.value, assembleTestModel(input));
});

test("truncating convex cells preserves each original frame, axial support and swept solid", () => {
  const input: IModelInput = {
    ...panel, connections: [], sites: [],
    parts: [{ id: "leaf", shape: {
      type: "loft", outer: [-2, 0, 1].map((y) => [
        { x: -1, y, z: -1 }, { x: 1, y, z: -1 }, { x: 1, y, z: 1 }, { x: -1, y, z: 1 },
      ]),
    } }],
  };
  const original = assembleTestModel(input);
  const form = { type: "truncate", share: 0.25 } as const;
  const detailed = assembleTestModel({ ...input, drawings: [{ part: "leaf", form }] });
  assert.deepEqual(assembleTestModel({ ...input, drawings: [{ part: "leaf", form }] }), detailed);
  assert.notEqual(detailed.key, original.key);
  assert.deepEqual(detailed.solids, original.solids);
  assert.deepEqual(detailed.moments, original.moments);
  assert.deepEqual(detailed.features, original.features);
  assert.deepEqual(detailed.model.cells, original.model.cells);
  assert.equal(detailed.model.parts.length, 2);
  const readers = [original, detailed].map((record) => modelReader(record, { tables: ["solids"], sites: [] }));
  for (const angle of [90, 45, 0, 90]) {
    const [low, high] = readers.map((reader) => reader.read({ type: "solids", state: { hinge: [angle] } }));
    assert.ok(low?.success && high?.success);
    assert.deepEqual(high.value, low.value);
  }
  for (const [i, part] of detailed.model.parts.entries()) {
    assert.deepEqual(part.transform, original.model.parts[i]!.transform);
    assert.ok(part.geometry.type === "mesh");
    const { positions } = part.geometry.mesh;
    for (const axis of [0, 2]) {
      const values = Array.from(positions).filter((_, j) => j % 3 === axis);
      assert.equal(Math.min(...values), -1);
      assert.equal(Math.max(...values), 1);
    }
    const ys = Array.from(positions).filter((_, j) => j % 3 === 1);
    assert.equal(Math.min(...ys), i === 0 ? -2 : 0);
    assert.equal(Math.max(...ys), i === 0 ? 0 : 1);
    const top = Math.max(...ys);
    let diagonal: number = -Infinity;
    for (let j = 0; j < positions.length; j += 3)
      diagonal = Math.max(diagonal, positions[j]! + positions[j + 1]! + positions[j + 2]!);
    // The nearest cut point to the old positive corner lies on its shortest edge.
    assert.equal(diagonal, 2 + top - (i === 0 ? 0.5 : 0.25));
  }
  const single = assembleTestModel({ ...input, drawings: [{ part: { path: ["leaf"], feature: 1 }, form }] });
  assert.deepEqual(single.model.parts, [original.model.parts[0], detailed.model.parts[1]]);
  const overlap = compile({ ...input, drawings: [
    { part: { path: ["leaf"], feature: 1 }, form },
    { part: "leaf", form },
  ] });
  assert.ok(!overlap.success && overlap.value);
  assert.deepEqual(overlap.errors.map(({ kind }) => kind), ["duplicate"]);
  assert.deepEqual(overlap.value.model.parts, single.model.parts);
});

test("truncating a non-cell or removing the whole edge retains the source with a finding", () => {
  const result = compile({ ...panel, drawings: [
    { part: "leaf", form: { type: "truncate", share: 0.1 } },
  ] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind }) => kind), ["unsupported"]);
  assert.deepEqual(result.value, assembleTestModel(panel));
  const input: IModelInput = { ...panel, connections: [], sites: [], parts: [{
    id: "leaf", shape: { type: "convex", points: [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 3 },
    ] },
  }] };
  for (const share of [0, 0.5]) {
    const rejected = compile({ ...input, drawings: [{ part: "leaf", form: { type: "truncate", share } }] });
    assert.ok(!rejected.success && rejected.value);
    assert.deepEqual(rejected.errors.map(({ kind }) => kind), ["range"]);
    assert.deepEqual(rejected.value, assembleTestModel(input));
  }
  // Three vertices alone set a positive support. Only the origin can be cut.
  const resultWithCut = assembleTestModel({
    ...input, drawings: [{ part: "leaf", form: { type: "truncate", share: 0.25 } }],
  });
  const { geometry } = resultWithCut.model.parts[0]!;
  assert.ok(geometry.type === "mesh");
  const points = new Set<string>();
  const { positions } = geometry.mesh;
  for (let i = 0; i < positions.length; i += 3)
    points.add(`${positions[i]},${positions[i + 1]},${positions[i + 2]}`);
  assert.deepEqual(points, new Set(["1,0,0", "0,2,0", "0,0,3", "0.25,0,0", "0,0.5,0", "0,0,0.75"]));
});

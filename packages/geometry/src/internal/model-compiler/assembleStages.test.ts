import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";

const draw: IAutoMovieModelDraw = {
  family: "panel",
  units: { width: "m", height: "m", sum: "m" },
  bands: {
    width: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "stock" } },
    height: { unit: "m", minimum: 1, maximum: 3, source: { type: "estimate", reason: "stock" } },
  },
  choices: { size: { options: { large: { fixed: { width: 2 } }, small: { fixed: { width: 1 } } } } },
  constraints: [{ terms: { width: 1, height: 1 }, maximum: 4, reason: "stock" }],
  laws: { sum: { operator: "+", left: { dimension: "width" }, right: { dimension: "height" } } },
  limits: { sum: { unit: "m", minimum: 0, maximum: null, open: "minimum", source: "size" } },
  unseeded: "midpoint",
};
const panel: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: { dimension: "sum" }, height: 1, depth: 1 },
    weight: { type: "measured", kg: 2 }, color: "#888888", roughness: 0.5,
  },
  ports: { origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
};
const assembly: IAutoMoviePartAssembly = {
  type: "assembly", base: "panel", draw, uses: { panel: { part: panel } }, joins: {},
  ports: { base: { use: "panel", name: "origin" } },
};

test("an assembly draws its own dimensions before choosing any child", () => {
  let visits: number = 0;
  const hidden: IAutoMoviePartUse = {
    get part(): IAutoMoviePartLeaf {
      ++visits;
      return panel;
    },
  };
  const result = AutoMovieGeometryModel.assemblePart({
    id: "case", mass: "omit",
    root: { part: {
      ...assembly,
      uses: {
        disabled: { enabled: 0, get part() { return hidden.part; } },
        absent: { when: { axis: "size", option: "small" }, get part() { return hidden.part; } },
      },
      joins: {
        omitted: { type: "fixed", from: { use: "panel", name: "origin" }, to: { use: "absent", name: "origin" } },
        off: { type: "fixed", from: { use: "panel", name: "origin" }, to: { use: "disabled", name: "origin" } },
      },
      variants: [
        { when: { axis: "size", option: "small" }, uses: { panel: hidden } },
        { when: { axis: "size", option: "large" }, uses: assembly.uses },
      ],
    } },
  });
  assert.equal(visits, 0);
  assert.ok(result.success);
  assert.deepEqual(result.value.model.dimensions, { width: 2, height: 1.5, sum: 3.5 });
  assert.deepEqual(result.value.model.provenance.models, { size: "large" });
  assert.equal(result.value.model.provenance.bands.height?.minimum, 1);
  assert.equal(result.value.model.provenance.units.sum, "m");
  assert.deepEqual(result.value.occurrences.map((row) => row.path), [["case", "panel"]]);
  const finished = AutoMovieGeometryModel.finishPartMass(result.value);
  assert.deepEqual(finished.model.dimensions, { width: 2, height: 1.5, sum: 3.5, mass: 2 });
  assert.equal(finished.model.provenance.models, result.value.model.provenance.models);
});

test("a use seed overrides the assembly seed without changing its declared draw", () => {
  const part = { ...assembly, draw: { ...draw, seed: 11 } };
  const heights = new Set<number>();
  for (const seed of [31, 47, 31]) {
    const expected = AutoMovieGeometryModel.resolveDraw({
      ...draw, seed, choices: { size: { ...draw.choices!.size!, value: "large" } },
    });
    const made = AutoMovieGeometryModel.assemblePart({
      id: "case", mass: "omit", root: { part, seed, choices: { size: "large" } },
    });
    assert.ok(expected.success && made.success);
    assert.deepEqual(made.value.model.dimensions, expected.value.dimensions);
    assert.deepEqual(made.value.model.provenance, expected.value.provenance);
    const { height, sum } = made.value.model.dimensions;
    assert.ok(height !== undefined && height >= 1 && height <= 2);
    assert.equal(sum, 2 + height);
    heights.add(height);
  }
  assert.equal(heights.size, 2);
  assert.equal(part.draw.seed, 11);
});

test("an occurrence replaces its assembly draw and a reference carries its scoped provenance", () => {
  const child = AutoMovieGeometryModel.assemblePart({
    id: "child", reference: true, mass: "omit",
    root: {
      part: { ...assembly, draw: { family: "other", units: { other: "m" }, fixed: { other: 8 } } },
      draw: {
        ...draw,
        choices: { size: { options: { small: { figures: { width: 1 } } } } },
      },
      choices: { size: "small" }, seed: 19, values: { height: 2 },
    },
  });
  assert.ok(child.success);
  assert.deepEqual(child.value.model.dimensions, { height: 2, width: 1, sum: 3 });
  const parent = AutoMovieGeometryModel.assemblePart({
    id: "parent", resolveCompiled: () => child.value,
    root: { part: {
      type: "assembly", base: "insert", joins: {},
      uses: { insert: { part: { type: "reference", target: "part-model", id: "child" } } },
    } },
  });
  assert.ok(parent.success);
  assert.equal(parent.value.model.dimensions["insert/sum"], 3);
  assert.equal(parent.value.model.provenance.models["insert/size"], "small");
  assert.equal(parent.value.model.provenance.units["insert/sum"], "m");
  assert.equal(parent.value.model.provenance.figures["insert/width"], "insert/size");
  assert.equal(Object.hasOwn(child.value.model.dimensions, "insert/sum"), false);
});

test("a raw coat keeps the physical tables and reports unknown paths in declaration order", () => {
  const base = AutoMovieGeometryModel.assemblePart({ id: "case", root: { part: assembly } });
  const painted = AutoMovieGeometryModel.assemblePart({
    id: "case", root: {
      part: { ...assembly, uses: { panel: { part: panel, coats: { ".": { roughness: 0.25 } } } } },
      coats: { absent: "#ff0000", panel: "#000000", missing: "#ffffff" },
    },
  });
  assert.ok(base.success && !painted.success && painted.value);
  assert.deepEqual(painted.errors.map((error) => error.segments), [
    ["root", "coats", "absent"], ["root", "coats", "missing"],
  ]);
  assert.deepEqual(painted.value.solids, base.value.solids);
  assert.deepEqual(painted.value.moments, base.value.moments);
  const scene = painted.value.scene;
  const material = scene.materials.find(({ id }) => id === scene.parts[0]!.material);
  assert.equal(material?.roughness, 0.25);
  assert.equal(material?.baseColor.r, 0);
});

test("an invalid coat leaves later finishes available on leaves with no prior material", () => {
  const bare: IAutoMoviePartLeaf = {
    ...panel, element: { shape: panel.element.shape, weight: panel.element.weight },
  };
  const result = AutoMovieGeometryModel.assemblePart({
    id: "case", root: {
      part: { ...assembly, uses: { panel: { part: bare, coats: { ".": "#000000" } } } },
      coats: { panel: "#not-a-swatch" },
    },
  });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map((error) => error.segments), [["root", "coats", "panel"]]);
  const scene = result.value.scene;
  assert.equal(scene.materials.find((row) => row.id === scene.parts[0]!.material)?.baseColor.r, 0);
});

test("a copy coat survives a shared drawing and low detail draws nothing", () => {
  const made = AutoMovieGeometryModel.assemblePart({
    id: "pair", root: {
      part: {
        type: "assembly", base: "stand", draw, joins: {},
        rig: { channels: [{ id: "gloss", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
        outputs: [
          { channel: "gloss", factor: 1, to: { type: "look", part: "panel", key: "left", property: "roughness" } },
        ],
        uses: {
          stand: { part: { type: "frame", ports: {} } },
          panel: {
            part: { ...panel, drawing: { type: "bevel", width: 3.5, height: 1, depth: 1, inset: 0.05 } },
            copies: [
              { key: "left", frame: { xyz: [-2, 0, 0], xyzw: [0, 0, 0, 1] } },
              { key: "right", frame: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] } },
            ],
          },
        },
      },
      coats: { "panel[left]": { roughness: 0.75 }, panel: { roughness: 0.25 } },
    },
  });
  assert.ok(made.success);
  let calls: number = 0;
  for (const detail of ["low", "high"] as const) {
    const scene = AutoMovieGeometryModel.realizePartAppearance(made.value, {
      detail,
      drawingOf(form) {
        ++calls;
        return AutoMovieGeometryModel.drawForm(form);
      },
    });
    assert.ok(scene.success);
    assert.equal(calls, detail === "low" ? 0 : 1);
    assert.equal(scene.value.parts.length, 2);
    for (const [name, roughness] of [["panel[left]", 0.75], ["panel[right]", 0.25]] as const) {
      const id: string | undefined = made.value.occurrences.find((row): boolean => row.path[1] === name)?.partIds[0];
      const part: IAutoMovieModelPart | undefined = scene.value.parts.find((row): boolean => row.id === id);
      assert.ok(part);
      const output: IAutoMovieModelOutput["to"] | undefined = scene.value.outputs?.[0]?.to;
      assert.ok(output?.type === "material");
      assert.equal(output.material === part.material, name === "panel[left]");
      assert.equal(scene.value.materials.find((row) => row.id === part.material)?.roughness, roughness);
    }
  }
});

test("a reflected span meets the placed surface inside a scaled assembly", () => {
  const origin = panel.ports.origin!;
  const shell: IAutoMoviePartLeaf = {
    ...panel,
    ports: { pin: { ...origin, frame: { xyz: [2.5, 0, 0], xyzw: [0, 0, 0, 1] } } },
    element: { ...panel.element, shape: { type: "sphere", radius: 0.5 } },
  };
  const housing: IAutoMoviePartAssembly = {
    type: "assembly", base: "shell", joins: {}, uses: { shell: { part: shell } },
    ports: { pin: { use: "shell", name: "pin" } },
  };
  const span: IAutoMoviePartLeaf = {
    ...panel,
    ports: { origin, end: { ...origin, project: { type: "along", fraction: 1 } } },
    element: {
      ...panel.element,
      shape: {
        type: "strut", radius: 0.01, surfaceEnds: { to: "housing/shell" },
        from: { part: null, offset: { x: 0 } }, to: { part: null, offset: { x: 1 } },
      },
    },
  };
  const stored = AutoMovieGeometryModel.assemblePart({
    id: "insert", reference: true, root: { part: housing, scale: 2 },
  });
  assert.ok(stored.success);
  const uses: readonly IAutoMoviePartUse[] = [
    { part: housing, scale: 2 },
    { part: { type: "reference", target: "part-model", id: "insert" } },
  ];
  for (const use of uses)
    for (const scale of [0.5, 1, 2]) {
      let builds: number = 0;
      const result = AutoMovieGeometryModel.assemblePart({
        id: "case", resolveCompiled: () => stored.value,
        formsOf(request) {
          if (request.shape.type === "sphere") ++builds;
          return AutoMovieGeometryModel.buildForms(request);
        },
        root: { part: {
          type: "assembly", base: "housing",
          uses: { housing: use, span: { part: span, mirror: "x", scale } },
          joins: { pin: { type: "fixed", from: { use: "housing", name: "pin" }, to: { use: "span", name: "origin" } } },
          ports: { end: { use: "span", name: "end" } },
        } },
      });
      assert.ok(result.success);
      assert.equal(builds, use.part.type === "reference" ? 0 : 1);
      assert.deepEqual(result.value.ports.end?.restFrame.translation, { x: 1, y: 0, z: 0 });
    }
});

test("a publication reads each deferred law independently and keeps valid rows", () => {
  const { view } = createCachedModelHarness();
  const pair = { against: "wood", static: 0.5, kinetic: 0.25, source: "measured" };
  const beam = { radius: 0.1, tip: 0.05, stiffness: 1e9, density: 500, leaves: 0, damping: 0.1 };
  const made = AutoMovieGeometryModel.assemblePart({
    id: "case", root: {
      part: assembly, acoustic: "wood", frictions: { panel: [pair], absent: [pair] },
      stems: { panel: { ...beam, length: { dimension: "sum" } } },
    },
  });
  assert.ok(made.success);
  const publication = AutoMovieGeometryModel.publishPart(view, made.value, 3);
  const id = publication.model.parts[0]!.id;
  const acoustic = view.product(publication, { type: "acoustic" });
  const beams = view.product(publication, { type: "beams" });
  assert.ok(acoustic.success && beams.success);
  assert.equal(acoustic.value, "wood");
  assert.deepEqual(beams.value, { [id]: { ...beam, length: 3.5 } });
  const pairs = view.product(publication, { type: "frictions" });
  assert.ok(!pairs.success);
  assert.deepEqual(pairs.value, { [id]: [pair] });
  assert.equal(pairs.errors.length, 1);
  assert.equal(pairs.errors[0]?.kind, "reference");
});

test("a published part keeps both pose projections at one revision until close", () => {
  const { view, executions } = createCachedModelHarness();
  const compiled = AutoMovieGeometryModel.assemblePart({ id: "case", root: { part: assembly } });
  assert.ok(compiled.success);
  const publication = AutoMovieGeometryModel.publishPart(view, compiled.value, 17);
  const result = view.prepare(publication, {
    tables: ["pose"], sites: [], parts: { ports: ["base"], controls: [] },
  });
  assert.ok(result.success);
  const reader = result.value;
  assert.equal(reader.revision, 17);
  const before = new Map(executions);
  for (const count of [8, 16])
    for (let index: number = 0; index < count; ++index) {
      assert.deepEqual(reader.pose({}).value?.ports.base?.xyz, [0, 0, 0]);
      const pose = reader.read({ type: "pose", state: {} });
      assert.deepEqual(pose.value?.parts, publication.model.parts);
      assert.deepEqual(reader.batch([{ type: "pose", state: {} }]), [pose]);
    }
  assert.deepEqual(executions, before);
  reader.close();
  assert.equal(reader.pose({}).value, null);
  const stale = reader.read({ type: "pose", state: {} });
  assert.ok(!stale.success);
  assert.equal(stale.errors[0]?.kind, "stale");
});

test("mass rig skips volume, mass and inertia calculation while preserving frames, joints, ports and solids", () => {
  const rig = AutoMovieGeometryModel.assemblePart({
    id: "case",
    mass: "rig",
    root: { part: assembly },
  });
  const full = AutoMovieGeometryModel.assemblePart({
    id: "case",
    root: { part: assembly },
  });
  assert.ok(rig.success && full.success);
  assert.deepEqual(rig.value.masses, {});
  assert.deepEqual(rig.value.moments, {});
  assert.deepEqual(rig.value.linkProperties, {});
  assert.equal(rig.value.model.properties, null);
  assert.equal(rig.value.scene.body, null);
  assert.equal(rig.value.deferredMass, undefined);
  assert.equal(Object.hasOwn(rig.value.model.dimensions, "mass"), false);
  assert.deepEqual(rig.value.linkFrames, full.value.linkFrames);
  assert.deepEqual(rig.value.joints, full.value.joints);
  assert.deepEqual(rig.value.ports, full.value.ports);
  assert.deepEqual(rig.value.controls, full.value.controls);
  assert.deepEqual(rig.value.sites, full.value.sites);
  assert.deepEqual(rig.value.solids, full.value.solids);
});

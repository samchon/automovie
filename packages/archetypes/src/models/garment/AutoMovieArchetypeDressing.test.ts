import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieCompilerModel } from "@automovie/compiler";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { assertGarmentTranslation } from "../../internal/test/archetypes/assertGarmentTranslation";
import { AutoMovieArchetypeDressing } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentFabric } from "./AutoMovieArchetypeGarmentFabric";
import { AutoMovieArchetypePatch } from "./AutoMovieArchetypePatch";
import { AutoMovieArchetypeDrape } from "./AutoMovieArchetypeDrape";

it.each([0, 0.002])("combines a patch and two independently placed sheets with ordered clearance and joint coverage at skin height %s", (z) => {
  const positions = [0,0,z, 1,0,z, 1,1,z, 0,1,z];
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.002 });
  const base = { fabric, stretch: 0.05, clearance: 0.002, color: "#aabbcc" };
  const patch = AutoMovieArchetypePatch.draft(undefined, {
    density: fabric.density, cut: {
      id: "gauze", grain: { x: 0, y: 1 }, allowance: 0,
      shape: { type: "strip", width: 0.5, length: 0.9 },
      placement: { translation: { x: 0, y: 0, z: 0 } },
    },
  });
  const panel = AutoMovieArchetypeGarment.strip({ id: "front", width: 0.5, length: 0.9, allowance: 0,
    free: { top: "neck", left: "side", right: "side", bottom: "hem" } });
  const sheet = AutoMovieArchetypeDrape.draft(undefined, { density: fabric.density, cut: { panel: panel.pieces[0]!, straps: [], sites: [] } });
  const outer = (id: string, x: number, z: number) => AutoMovieArchetypeDressing.layer({
    ...base, id, garment: sheet, at: { x, y: 0.05, z },
    placements: { front: { translation: { x: 0, y: 0, z: 0 } } },
    passages: [{ opening: "neck", girth: 0.4 }],
  });
  const stack = AutoMovieArchetypeDressing.draft(undefined, {
    id: "stand", wearer: {
      type: "surface", positions, indices: [0,1,2, 0,2,3],
      joints: { base: { x: 0, y: 0, z }, up: { x: 0, y: 1, z }, side: { x: 1, y: 0, z } },
    },
    layers: [
      AutoMovieArchetypeDressing.layer({ ...base, id: "base", garment: patch, at: { x: 0.3, y: 0.5, z: 0.01 } }),
      [outer("inner", 0.25, 0.02), outer("outer", 0.45, 0.03)],
    ],
    coverage: {
      standoff: { minimum: 0, maximum: 0.04 },
      regions: [{ name: "front", by: ["base", "outer"], parts: [{
        bounds: ["side", "up"].flatMap((joint) => [
          { type: "beyond" as const, from: ["base"], to: [joint], share: 0.1 },
          { type: "before" as const, from: ["base"], to: [joint], share: 0.9 },
        ]),
      }] }],
    },
  });
  const layers = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
  assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
  assert.deepEqual(layers.value.map((l) => l.id), ["base", "inner", "outer"]);
  for (const sheet of layers.value.slice(1))
    assert.ok(sheet.cut.topology!.rims[0]!.names.includes("neck"));
  const fit = archetypeFamilyCompiler.model.product(stack, { type: "fit" });
  assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
  const report = fit.value.update(positions, fit.value.layers.map((l) => new Float32Array(l.positions.length)), true);
  assert.ok(report.success, report.success ? "" : JSON.stringify(report));
  assert.deepEqual(report.regions.map(({ name, success, reason }) => [name, success, reason]), [["front", true, null]]);
  assert.deepEqual(report.findings ?? [], []);
  assert.deepEqual(report.warnings ?? [], []);
  assert.equal(report.regions[0]!.bare, undefined);
  assert.ok(nclose(report.regions[0]!.required, 0.64, 1e-6));
  assert.equal(report.regions[0]!.uncovered, 0);
  assert.equal(report.regions[0]!.unresolved, 0);
  assert.deepEqual(report.contacts!.map(({ inner, outer }) => [inner, outer].join("/")).sort(), [
    "/base", "/inner", "/outer", "base/inner", "base/outer", "inner/outer",
  ]);
  for (const [i, name] of ["base", "inner", "outer"].entries()) {
    const skin = report.contacts!.find((c) => c.inner === null && c.outer === name)!;
    assert.ok(nclose(skin.gap, (i + 1) * 0.01 - fabric.thickness / 2 - z, 1e-6));
  }
  const gaps = report.contacts!.filter((c) => c.inner !== null);
  assert.equal(gaps.length, 3);
  for (const gap of gaps)
    assert.ok(nclose(gap.gap, gap.inner === "base" && gap.outer === "outer" ? 0.018 : 0.008, 1e-6));
  assertGarmentTranslation(fit.value, positions, report);
  // The inner sheet spans the 50 mm gap but has no share in this coverage request.
  const shifted = AutoMovieArchetypeDressing.draft(undefined, {
    ...stack, id: "shifted", layers: [stack.layers[0]!, stack.layers[1]!, outer("outer", 0.6, 0.03)],
  });
  const changed = archetypeFamilyCompiler.model.product(shifted, { type: "fit" });
  assert.ok(changed.success, changed.success ? "" : JSON.stringify(changed.errors));
  const missed = changed.value.update(positions, changed.value.layers.map((l) => new Float32Array(l.positions.length)), true);
  assert.ok(!missed.success);
  assert.deepEqual(missed.regions.map(({ name, success, reason }) => [name, success, reason]), [["front", false, null]]);
  assert.deepEqual(missed.findings ?? [], []);
  assert.deepEqual(missed.warnings ?? [], []);
  assert.ok(nclose(missed.regions[0]!.required, 0.64, 1e-6));
  assert.ok(nclose(missed.regions[0]!.uncovered, 0.04, 1e-6));
  assert.equal(missed.regions[0]!.unresolved, 0);
  assert.ok(missed.regions[0]!.bare);
  assert.equal(missed.contacts!.length, 6);
  // Permit the middle sheet over the exact same skin, with the same layer positions.
  const filled = archetypeFamilyCompiler.model.product(AutoMovieArchetypeDressing.draft(undefined, {
    ...shifted, id: "filled", coverage: {
      ...shifted.coverage!,
      regions: [{ ...shifted.coverage!.regions[0]!, by: ["base", "inner", "outer"] }],
    },
  }), { type: "fit" });
  assert.ok(filled.success, filled.success ? "" : JSON.stringify(filled.errors));
  const covered = filled.value.update(positions, filled.value.layers.map((l) => new Float32Array(l.positions.length)), true);
  assert.ok(covered.success, JSON.stringify(covered));
  assert.deepEqual(covered.findings ?? [], []);
  assert.deepEqual(covered.warnings ?? [], []);
  assert.deepEqual(covered.regions.map(({ name, success, reason, uncovered, unresolved }) =>
    [name, success, reason, uncovered, unresolved]), [["front", true, null, 0, 0]]);
  assert.ok(nclose(covered.regions[0]!.required, 0.64, 1e-6));
  assert.equal(covered.regions[0]!.bare, undefined);
  assert.equal(covered.contacts!.length, 6);
  for (const { inner, outer, gap } of covered.contacts!) {
    const prior = missed.contacts!.find((contact) => contact.inner === inner && contact.outer === outer);
    assert.ok(prior && nclose(prior.gap, gap, 1e-6) && gap >= 0);
  }
  const tight = archetypeFamilyCompiler.model.product(AutoMovieArchetypeDressing.draft(undefined, { ...stack, id: "tight", layers: [
    { ...outer("outer", 0.45, 0.03), clearance: 0 },
  ] }), { type: "layers" });
  assert.ok(!tight.success && tight.errors.some((e) => e.path.includes("clearance")));
});

it("preserves a short sewing interval warning on the dressing and its posed report", () => {
  // The two squares start 10 mm apart. A single sewing frame cannot establish rest,
  // even when the joined cloth subsequently settles on the level stand.
  const fabric = AutoMovieArchetypeGarmentFabric.declare({
    preset: "interlock", density: 2, thickness: 0.001, warp: 200, weft: 200,
    shear: 20, bending: 1e-5, damping: 0.05, friction: 0.5,
  });
  const square = { width: 0.1, length: 0.1, allowance: 0 };
  const a = AutoMovieArchetypeGarment.strip({
    ...square, id: "a", free: { bottom: "edge", left: "edge", top: "edge" },
    placement: { translation: { x: 0, y: 0.02, z: 0.05 }, turn: { x: -90 } },
  });
  const b = AutoMovieArchetypeGarment.strip({
    ...square, id: "b", free: { bottom: "edge", right: "edge", top: "edge" },
    placement: { translation: { x: 0.11, y: 0.02, z: 0.05 }, turn: { x: -90 } },
  });
  const garment = AutoMovieArchetypeGarment.draft(undefined, {
    id: "sheet", density: fabric.density,
    parts: [a, b, AutoMovieArchetypeGarment.join({ id: "centre", a: a.ports.right!, b: b.ports.left! })],
  });
  const positions = [
    -0.2,-0.4,-0.2, -0.2,-0.4,0.2, -0.2,0,-0.2, -0.2,0,0.2,
    0.2,-0.4,-0.2, 0.2,-0.4,0.2, 0.2,0,-0.2, 0.2,0,0.2,
  ];
  const stack = AutoMovieArchetypeDressing.draft(undefined, {
    id: "brief", deviation: 0,
    wearer: {
      type: "surface", positions, joints: {},
      indices: [0,1,3, 0,3,2, 4,6,7, 4,7,5, 0,4,5, 0,5,1, 2,3,7, 2,7,6, 0,2,6, 0,6,4, 1,5,7, 1,7,3],
    },
    layers: [AutoMovieArchetypeDressing.layer({
      id: "sample", garment, fabric, color: "#aabbcc", stretch: 0.1,
      at: { x: -0.105, y: 0, z: 0 }, clearance: 0.002, moves: { stitches: 1 / 60 },
    })],
  });
  const layers = archetypeFamilyCompiler.model.product(stack, { type: "layers" });
  const fit = archetypeFamilyCompiler.model.product(stack, { type: "fit" });
  assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
  assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
  for (const result of [layers, fit]) {
    assert.ok(result.warnings?.length === 1, JSON.stringify(result.warnings));
    assert.match(result.warnings[0]!.reason, /still moves with/u);
  }
  const report = fit.value.update(positions, fit.value.layers.map((l) => new Float32Array(l.positions.length)), true);
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(report.findings ?? [], []);
  assert.ok(report.warnings?.length === 1, JSON.stringify(report.warnings));
  assert.match(report.warnings[0]!, /still moves with/u);
  assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]), [[null, "sample"]]);
  assert.ok(report.contacts![0]!.gap >= 0);
});

it("changes a hold and clears a passage on one use without changing the shared tube", () => {
  const tube = AutoMovieArchetypeGarment.tube({ id: "sleeve", top: "arm", bottom: "wrist", width: 0.2, length: 0.24, allowance: 0 });
  const garment = AutoMovieArchetypeGarment.draft(undefined, {
    id: "sleeve", density: 0.2, parts: [tube],
    holds: [{ opening: "arm", level: 0 }], passages: [{ opening: "wrist", girth: 0.18 }],
  });
  const layer = {
    id: "one", garment, fabric: AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock" }), stretch: 0.05,
    clearance: 0.002, color: "#aabbcc", at: { x: 0, y: 0, z: 0 },
  };
  const second = AutoMovieArchetypeDressing.layer({ ...layer, id: "two", holds: [{ opening: "wrist", level: 0.03 }], passages: [] });
  const first = AutoMovieArchetypeDressing.layer(layer);
  assert.deepEqual(first.garment.holds, [{ opening: "arm", level: 0 }]);
  assert.deepEqual(first.garment.passages, [{ opening: "wrist", girth: 0.18 }]);
  assert.deepEqual(second.garment.passages, []);
  for (const [use, opening, level] of [[first, "arm", 0], [second, "wrist", 0.03]] as const) {
    const cut = archetypeFamilyCompiler.model.product(use.garment, { type: "cut" });
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.deepEqual(cut.value.holds.map((hold) => [hold.opening, hold.level]), [[opening, level]]);
    assert.deepEqual(cut.value.topology!.rims.flatMap(({ names }) => names).sort(), ["arm", "wrist"]);
  }
});

it("binds placements to the occupied columns of direct and referenced patch rows", () => {
  const compiler = new AutoMovieCompilerModel();
  try {
    const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.002 });
    const rim = "rim.{i}";
    const pin = "centre.{i.row}.{i.column}";
    const panel = AutoMovieArchetypeGarment.strip({
      id: "pad.{i.row}.{i.column}", width: "width.{i}", length: 0.2, allowance: 0,
      free: { top: rim, bottom: rim, left: rim, right: rim },
      placement: {
        pivot: pin, translation: {
          x: { at: 0.2, plus: { pitch: "{i.column}" } },
          y: { at: 0.2, plus: { pitch: "{i.row}" } }, z: 0,
        },
      },
    });
    const pieces = [{
      ...panel.pieces[0]!,
      points: [{ type: "point" as const, id: pin, x: 0.1, y: 0.1 }],
    }];
    const pads = AutoMovieArchetypeGarment.draft(undefined, {
      id: "pads", density: fabric.density, parts: [{
        id: "front", part: {
          figures: [{ id: "pitch", value: 0.3 }],
          groups: [{
            index: "i",
            count: { name: "pads", value: 3, least: 1, reason: "cover the front" },
            each: { figures: [{
              id: "width.{i}", value: { type: "section", section: "band.{i.row}", arc: "frontLeft" },
            }] },
            sections: [{
              count: { name: "rows", value: 2, least: 1, reason: "pairs of pads" },
              each: [{ pieces }, { pieces }],
            }],
          }],
        },
      }],
    });
    assert.ok(compiler.add(pads).success);
    const frame = (x: number, y: number) => ({ translation: { x, y, z: 0 } });
    const placements = {
      "front.pad.0.0": frame(0.1, 0.1), "front.pad.0.1": frame(0.4, 0.1),
      "front.pad.1.0": frame(0.1, 0.4),
    };
    // At the two band heights the diamond has quarter arcs of 120/160/200 and 150/200/250 mm.
    const cutFor = {
      type: "surface" as const, joints: {},
      positions: [
        0.105,0,0, 0,0,-0.14, -0.105,0,0, 0,0,0.14,
        0.165,2,0, 0,2,-0.22, -0.165,2,0, 0,2,0.22,
      ],
      indices: [0,1,5, 0,5,4, 1,2,6, 1,6,5, 2,3,7, 2,7,6, 3,0,4, 3,4,7],
      sections: { "band.0": { x: 0, y: 0.5, z: 0 }, "band.1": { x: 0, y: 1.5, z: 0 } },
    };
    const base = AutoMovieArchetypeDressing.layer({
      id: "bib", garment: pads, fabric, color: "#aabbcc", placements, cutFor,
      stretch: 0.05, clearance: 0.002, at: { x: 0, y: 0, z: 0.01 },
    });
    const reference = { type: "reference", target: "garment", id: pads.id, scope: [] } as const;
    const wearer = {
      type: "surface" as const,
      joints: { origin: { x: 0, y: 0, z: 0 }, side: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
      positions: [0,0,0, 1,0,0, 1,1,0, 0,1,0], indices: [0,1,2, 0,2,3],
    };
    const region = (name: string, start: number, end: number) => ({
      name, by: ["bib"], parts: [{ bounds: [
        { type: "beyond" as const, from: ["origin"], to: ["side"], share: start },
        { type: "before" as const, from: ["origin"], to: ["side"], share: end },
        { type: "beyond" as const, from: ["origin"], to: ["up"], share: 0.425 },
        { type: "before" as const, from: ["origin"], to: ["up"], share: 0.575 },
      ] }],
    });
    const shared = AutoMovieArchetypeDressing.layer({ ...base, garment: reference });
    assert.deepEqual(shared.garment, reference);
    for (const layer of [base, shared]) {
      const stack = AutoMovieArchetypeDressing.draft(undefined, {
        id: "stand", wearer,
        layers: [{ ...layer, placements: { ...placements, "front.pad.1.1": frame(0.4, 0.4) } }],
      });
      const restored: typeof stack = JSON.parse(JSON.stringify(stack));
      const layers = compiler.product(restored, { type: "layers" });
      assert.ok(!layers.success);
      assert.deepEqual(layers.errors.map(({ kind, segments }) => [kind, segments]),
        [["reference", ["layers", 0, "placements", "front.pad.1.1"]]]);
      assert.deepEqual(layers.value!.map((layer) => layer.id), ["bib"]);
      const cut = layers.value![0]!.cut;
      assert.deepEqual(cut.pattern.panels.map((panel) => panel.id), Object.keys(placements));
      for (const [id, place] of Object.entries(placements)) {
        assert.deepEqual(cut.placements[id]!.translation, place.translation);
        const outline = cut.outlines.find((o) => o.panel === id);
        assert.ok(outline && nclose(outline.grossArea, id === "front.pad.1.0" ? 0.05 : 0.04, 1e-10));
      }
      const corrected = compiler.product(AutoMovieArchetypeDressing.draft(undefined, {
        ...stack, layers: [layer],
      }), { type: "layers" });
      assert.ok(corrected.success, corrected.success ? "" : JSON.stringify(corrected.errors));
      const bounds = corrected.value[0]!.surface.bounds!;
      assert.ok(nclose(bounds.min.x, 0.1, 1e-10) && nclose(bounds.min.y, 0.1, 1e-10));
      assert.ok(nclose(bounds.max.x, 0.6, 1e-10) && nclose(bounds.max.y, 0.6, 1e-10));
      // Replace only the first row. The last pad still uses its scoped pivot and row pitch.
      const partial = AutoMovieArchetypeDressing.draft(undefined, {
        id: "partial", wearer, layers: [[{
          ...layer, placements: { "front.pad.0.0": frame(0.05, 0.1), "front.pad.0.1": frame(0.35, 0.1) },
        }]],
        coverage: {
          standoff: { minimum: 0, maximum: 0.04 },
          regions: [region("last", 0.125, 0.275), region("absent", 0.425, 0.575)],
        },
      });
      const mixed = compiler.product(partial, { type: "layers" });
      assert.ok(mixed.success, mixed.success ? "" : JSON.stringify(mixed.errors));
      const frames = mixed.value[0]!.cut.placements;
      assert.deepEqual(frames["front.pad.0.0"]!.pivot, { x: 0, y: 0 });
      assert.deepEqual(frames["front.pad.0.0"]!.translation, { x: 0.05, y: 0.1, z: 0 });
      assert.deepEqual(frames["front.pad.1.0"]!.pivot, { x: 0.1, y: 0.1 });
      assert.deepEqual(frames["front.pad.1.0"]!.translation, { x: 0.2, y: 0.5, z: 0 });
      const fit = compiler.product(partial, { type: "fit" });
      assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
      const report = fit.value.update(wearer.positions, fit.value.layers.map((l) => new Float32Array(l.positions.length)), true);
      assert.ok(!report.success);
      assert.deepEqual(report.findings ?? [], []);
      assert.deepEqual(report.warnings ?? [], []);
      assert.deepEqual(report.regions.map(({ name, success, reason, unresolved }) =>
        [name, success, reason, unresolved]), [["last", true, null, 0], ["absent", false, null, 0]]);
      for (const area of report.regions) assert.ok(nclose(area.required, 0.0225, 1e-6));
      assert.equal(report.regions[0]!.uncovered, 0);
      assert.ok(nclose(report.regions[1]!.uncovered, 0.0225, 1e-6));
      assert.ok(report.regions[1]!.bare);
    }
  } finally {
    compiler.close();
  }
});

it("keeps valid placement overrides and reports each unknown piece on its layer", () => {
  const compiler = new AutoMovieCompilerModel();
  try {
    const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.002 });
    const frame = (x: number) => ({ translation: { x, y: 0, z: 0 } });
    const patch = AutoMovieArchetypePatch.draft(undefined, {
      density: fabric.density, cut: {
        id: "gauze", grain: { x: 0, y: 1 }, allowance: 0,
        shape: { type: "strip", width: 0.5, length: 0.9 }, placement: frame(0),
      },
    });
    assert.ok(compiler.add(patch).success);
    const base = AutoMovieArchetypeDressing.layer({
      id: "base", garment: patch, fabric, color: "#aabbcc",
      stretch: 0.05, clearance: 0.002, at: { x: 0, y: 0, z: 0.01 },
    });
    const wearer = {
      type: "surface" as const, joints: {},
      positions: [0,0,0, 1,0,0, 1,1,0, 0,1,0], indices: [0,1,2, 0,2,3],
    };
    const reference = { type: "reference", target: "garment", id: patch.id, scope: [] } as const;
    for (const garment of [patch, reference]) {
      const outer = (placements: AutoMovieArchetypeDressing.IParams["placements"]) => {
        const use = { ...base, id: "outer", at: { x: 0, y: 0, z: 0.03 }, placements };
        return garment.type === "reference" ? AutoMovieArchetypeDressing.layer({ ...use, garment }) : AutoMovieArchetypeDressing.layer(use);
      };
      const layer = outer({
        typo: frame(1), gauze: frame(0.12), "absent.port": frame(2), ["__proto__"]: frame(3),
      });
      const stack = AutoMovieArchetypeDressing.draft(undefined, {
        id: "stand", wearer, deviation: -0.001, layers: [base, layer],
      });
      const restored: typeof stack = JSON.parse(JSON.stringify(stack));
      const layers = compiler.product(restored, { type: "layers" });
      assert.ok(!layers.success);
      const paths = ["__proto__", "absent.port", "typo"].map((name) =>
        ["reference", "layers", 1, "placements", name]);
      assert.deepEqual(layers.errors.map((e) => [e.kind, ...e.segments]), paths);
      assert.deepEqual(layers.warnings?.map((w) => w.segments), [["deviation"]]);
      assert.deepEqual(layers.value!.map((l) => l.id), ["base", "outer"]);
      assert.ok(nclose(layers.value![0]!.surface.bounds!.min.x, -0.25, 1e-10));
      assert.ok(nclose(layers.value![1]!.surface.bounds!.min.x, -0.13, 1e-10));
      const fit = compiler.product(restored, { type: "fit" });
      assert.ok(!fit.success);
      assert.deepEqual(fit.errors.map((e) => [e.kind, ...e.segments]), paths);
      assert.deepEqual(fit.warnings?.map((w) => w.segments), [["deviation"]]);
      assert.deepEqual(fit.value!.layers.map((l) => l.name), ["base", "outer"]);
      const corrected = compiler.product(AutoMovieArchetypeDressing.draft(undefined, {
        ...stack, layers: [base, outer({ gauze: frame(0.18) })],
      }), { type: "layers" });
      assert.ok(corrected.success, corrected.success ? "" : JSON.stringify(corrected.errors));
      assert.ok(nclose(corrected.value[1]!.surface.bounds!.min.x, -0.07, 1e-10));
    }
  } finally {
    compiler.close();
  }
});

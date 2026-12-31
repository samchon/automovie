import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeDressing } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentFabric } from "./AutoMovieArchetypeGarmentFabric";
import { assertGarmentTranslation } from "../../internal/test/archetypes/assertGarmentTranslation";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypePatch } from "./AutoMovieArchetypePatch";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

it("cuts a single free perimeter without inventing a skin hold", () => {
  const shapes: AutoMovieArchetypePatch.IParams["shape"][] = [
    { type: "strip", width: 0.02, length: 0.1 },
    { type: "cross", width: 0.02, length: 0.1 },
    { type: "x", width: 0.02, length: 0.1 },
    { type: "disc", radius: 0.05, segments: 32 },
    { type: "star", radius: 0.05, inner: 0.02, tips: 5 },
    { type: "leaf", width: 0.04, length: 0.1, segments: 12 },
    { type: "outline", points: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.1 }] },
  ];
  for (const shape of shapes) {
    const cut = cutGarment(AutoMovieArchetypePatch.draft(undefined, { density: 0.15, cut: {
      id: shape.type, shape, allowance: 0.001, grain: { x: 0, y: 1 },
    } }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const outline = cut.value.outlines[0]!;
    assert.ok(outline.cutArea > outline.grossArea);
    assert.equal(cut.value.topology!.rims.length, 1);
    assert.equal(cut.value.holds.length, 0);
    if (shape.type === "cross" || shape.type === "x") assert.ok(nclose(outline.grossArea, 0.0036, 1e-10));
    if (shape.type === "outline") assert.ok(nclose(outline.grossArea, 0.005, 1e-10));
    if (shape.type === "strip") assert.ok(nclose(outline.grossArea, 0.002, 1e-10));
    if (shape.type === "star") {
      const edges = cut.value.pattern.panels[0]!.edges;
      assert.equal(edges.length, 10);
      for (const [i, edge] of edges.entries()) {
        const { x, y } = edge.points[0]!;
        const radius = i % 2 === 0 ? 0.05 : 0.02;
        assert.ok(nclose(x * x + y * y, radius * radius, 1e-12));
      }
    }
    if (shape.type === "leaf") {
      const sides = cut.value.pattern.panels[0]!.edges;
      assert.equal(sides.length, 2);
      for (const [i, edge] of sides.entries()) {
        assert.equal(edge.points.length, 13);
        const middle = edge.points[6]!;
        assert.ok(nclose(middle.x, i === 0 ? 0.02 : -0.02, 1e-12));
        assert.ok(nclose(middle.y, 0, 1e-12));
      }
    }
    if (shape.type === "disc") assert.ok(nclose(outline.grossArea, 0.00780361288, 1e-10));
  }
});

it("passes a patch's coverage request to the dressing without moving its rim", () => {
  const coverage = {
    standoff: { minimum: 0, maximum: 0.02 },
    regions: [{ name: "target", by: ["bandage"], parts: [{ bounds: [
      { type: "beyond" as const, from: ["base"], to: ["side"], share: 0.06 },
      { type: "before" as const, from: ["base"], to: ["side"], share: 0.1 },
      { type: "beyond" as const, from: ["base"], to: ["up"], share: 0.2 },
      { type: "before" as const, from: ["base"], to: ["up"], share: 0.26 },
    ] }] }],
  };
  const placement = { translation: { x: 0.08, y: 0.23, z: 0.012 } };
  const block = AutoMovieArchetypePatch.patch({
    id: "pad", grain: { x: 1, y: 0 }, allowance: 0, coverage, placement,
    shape: { type: "strip", width: 0.06, length: 0.1 },
  });
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.001 });
  const garment = AutoMovieArchetypeGarment.draft(undefined, { id: "bandage", parts: [block], density: fabric.density });
  const cut = cutGarment(garment);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(block.coverage, coverage);
  const positions = [0,0,0, 1,0,0, 1,1,0, 0,1,0];
  const fit = archetypeFamilyCompiler.model.product(AutoMovieArchetypeDressing.draft(undefined, {
    id: "stand", coverage: block.coverage,
    wearer: {
      type: "surface", positions, indices: [0,1,2, 0,2,3],
      joints: { base: { x: 0, y: 0, z: 0 }, side: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
    },
    layers: [AutoMovieArchetypeDressing.layer({
      garment, fabric, id: "bandage", color: "#aa9988", clearance: 0.002, stretch: 0.05,
      at: { x: 0, y: 0, z: 0 },
    })],
  }), { type: "fit" });
  assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
  assert.deepEqual(fit.warnings ?? [], []);
  const report = fit.value.update(positions, [new Float32Array(fit.value.layers[0]!.positions.length)], true);
  assert.deepEqual(report.warnings ?? [], []);
  assert.deepEqual(report.findings ?? [], []);
  assert.ok(report.success, JSON.stringify(report));
  assert.deepEqual(report.regions.map(({ name, success, reason }) => [name, success, reason]), [["target", true, null]]);
  assert.deepEqual(report.contacts!.map(({ inner, outer }) => [inner, outer]), [[null, "bandage"]]);
  assert.ok(nclose(report.contacts![0]!.gap, 0.0115, 1e-6));
  assert.ok(nclose(report.regions[0]!.required, 0.0024, 1e-8));
  assert.equal(report.regions[0]!.uncovered, 0);
  assert.equal(report.regions[0]!.unresolved, 0);
  assertGarmentTranslation(fit.value, positions, report);
  assert.deepEqual(cut.value.placements.pad!.translation, placement.translation);
  assert.ok(cut.value.topology!.rims[0]!.names.every((name) => name === "pad.rim"));
});

it("measures a shifted patch against the same target at both standoff limits", () => {
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", thickness: 0.001 });
  const positions = [0,0,0, 1,0,0, 1,1,0, 0,1,0];
  const coverage = {
    standoff: { minimum: 0.005, maximum: 0.02 },
    regions: [{ name: "square", by: ["pad"], parts: [{ bounds: ["side", "up"].flatMap((joint) => [
      { type: "beyond" as const, from: ["base"], to: [joint], share: 0.4 },
      { type: "before" as const, from: ["base"], to: [joint], share: 0.6 },
    ]) }] }],
  };
  const pad = AutoMovieArchetypePatch.patch({
    id: "pad", grain: { x: 0, y: 1 }, allowance: 0, coverage,
    shape: { type: "strip", width: 0.3, length: 0.3 },
    placement: { translation: { x: 0, y: 0, z: 0 } },
  });
  const garment = AutoMovieArchetypeGarment.draft(undefined, { id: "pad", parts: [pad], density: fabric.density });
  for (const [x, z, missing] of [[0.5, 0.012, 0], [0.6, 0.012, 0.01], [0.5, 0.003, 0.04], [0.5, 0.025, 0.04]] as const) {
    const stack = AutoMovieArchetypeDressing.draft(undefined, {
      id: "stand", coverage: pad.coverage, wearer: {
        type: "surface", positions, indices: [0,1,2, 0,2,3],
        joints: { base: { x: 0, y: 0, z: 0 }, side: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
      },
      layers: [AutoMovieArchetypeDressing.layer({
        garment, fabric, id: "pad", color: "#aa9988", clearance: 0.002, stretch: 0.05, at: { x, y: 0.5, z },
      })],
    });
    const fit = archetypeFamilyCompiler.model.product(stack, { type: "fit" });
    assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
    assert.deepEqual(fit.warnings ?? [], []);
    const report = fit.value.update(positions, [new Float32Array(fit.value.layers[0]!.positions.length)], true);
    assert.deepEqual(report.warnings ?? [], []);
    assert.deepEqual(report.findings ?? [], []);
    const area = report.regions[0]!;
    assert.equal(report.success, missing === 0, JSON.stringify(report));
    assert.equal(area.success, missing === 0);
    assert.equal(area.reason, null);
    assert.ok(nclose(area.required, 0.04, 1e-8));
    assert.ok(nclose(area.uncovered, missing, 1e-8), JSON.stringify(area));
    if (missing === 0) assert.equal(area.bare, undefined);
    else {
      assert.ok(area.bare);
      assert.ok(nclose(area.bare.at.z, 0, 1e-8));
      if (x === 0.5) {
        assert.ok(area.bare.gap !== null && nclose(area.bare.gap, z, 1e-6));
        assert.ok(area.bare.gap < coverage.standoff.minimum || area.bare.gap > coverage.standoff.maximum);
      }
    }
    assert.equal(area.unresolved, 0);
    assert.ok(nclose(report.contacts![0]!.gap, z - 0.0005, 1e-6));
  }
});

it("exposes every radial edge through a scoped port", () => {
  for (const shape of [
    { type: "star", radius: 0.05, inner: 0.02, tips: 5 },
    { type: "disc", radius: 0.05, segments: 7 },
  ] as const) {
    const part = AutoMovieArchetypePatch.patch({ id: "seal", grain: { x: 1, y: 0 }, allowance: 0, shape });
    const block = AutoMovieArchetypeGarment.block({ id: "badge", part });
    const expanded = AutoMovieCompiler.expandGarmentGroups(block);
    assert.ok(expanded.success, expanded.success ? "" : JSON.stringify(expanded.errors));
    const { ports, pieces } = expanded.value;
    assert.ok(ports && pieces);
    const count = shape.type === "star" ? 10 : 7;
    assert.equal(Object.keys(ports).length, count);
    assert.equal(pieces[0]!.runs.length, count);
    for (const [i, edge] of pieces[0]!.runs.entries()) {
      const key = `edge${i}`;
      const port: AutoMovieArchetypeGarment.IPort = ports[key]!;
      assert.equal(edge.id, `badge.${key}`);
      assert.equal(edge.from, `badge.corner${i}`);
      assert.deepEqual(port.runs.map(({ piece, run }) => [piece, run]), [["badge.seal", edge.id]]);
      assert.deepEqual(port.spans.map(({ panel, edge, from, to }) => [panel, edge, from, to]),
        [["badge.seal", edge.id, 0, 1]]);
    }
    const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "mark", density: 0.15, parts: [block] }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    assert.equal(cut.value.pattern.panels[0]!.edges.length, count);
    assert.deepEqual([...new Set(cut.value.topology!.rims[0]!.names)], ["badge.seal.rim"]);
  }
});

it("keeps a valid patch beside a rejected scoped disc", () => {
  const base = { id: "seal", grain: { x: 1, y: 0 }, allowance: 0 };
  const disc = (segments: number) => AutoMovieArchetypePatch.patch({ ...base, shape: { type: "disc", radius: 0.05, segments } });
  const draft = AutoMovieArchetypeGarment.draft(undefined, {
    id: "pair", density: 0.15,
    parts: [{ id: "bad", part: disc(2.5) }, { id: "good", part: disc(6) }],
  });
  const expanded = AutoMovieCompiler.expandGarmentGroups(draft);
  assert.ok(!expanded.success && expanded.errors.some((e) => e.value === 2.5));
  assert.deepEqual(expanded.value.pieces!.map(({ id, runs }) => [id, runs.length]),
    [["bad.seal", 0], ["good.seal", 6]]);
  assert.deepEqual(expanded.value.figures!.map(({ id }) => id), ["good.seal.sweep"]);
  const cut = cutGarment(draft);
  assert.ok(!cut.success && cut.errors.some((e) => e.path === "$.bad.seal.segments" && e.value === 2.5));
});

it("reports a star without recessed valleys", () => {
  const patch = AutoMovieArchetypePatch.patch({ id: "badge", grain: { x: 1, y: 0 }, allowance: 0,
    shape: { type: "star", radius: 0.03, inner: 0.04, tips: 6 } });
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "mark", parts: [patch], density: 0.1 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("badge.inner")));
});

it("rejects a fractional tip count before laying out a star", () => {
  for (const tips of [4.5, 2, 2 ** 32]) {
    const draft = AutoMovieArchetypePatch.draft(undefined, { density: 0.2, cut: {
      id: "seal", grain: { x: 1, y: 0 }, allowance: 0,
      shape: { type: "star", radius: 0.05, inner: 0.02, tips },
    } });
    assert.deepEqual(draft.pieces[0]!.runs, []);
    assert.deepEqual(draft.pieces[0]!.points, []);
    const expanded = AutoMovieCompiler.expandGarmentGroups(draft);
    assert.ok(!expanded.success && expanded.errors.some((e) => e.value === tips));
    assert.deepEqual(expanded.value.pieces![0]!.runs, []);
    assert.deepEqual(expanded.value.pieces![0]!.points, []);
    assert.deepEqual(expanded.value.figures, []);
    const cut = cutGarment(draft);
    assert.ok(!cut.success && cut.errors.some((e) => e.path === "$.seal.tips" && e.value === tips));
  }
});

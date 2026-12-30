import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeDressing as D } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypeGarmentFabric as F } from "./AutoMovieArchetypeGarmentFabric";
import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypePatch as P } from "./AutoMovieArchetypePatch";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

it("cuts a single free perimeter without inventing a skin hold", () => {
  const shapes: P.IParams["shape"][] = [
    { type: "strip", width: 0.02, length: 0.1 },
    { type: "cross", width: 0.02, length: 0.1 },
    { type: "x", width: 0.02, length: 0.1 },
    { type: "disc", radius: 0.05, segments: 32 },
    { type: "star", radius: 0.05, inner: 0.02, tips: 5 },
    { type: "leaf", width: 0.04, length: 0.1, segments: 12 },
    { type: "outline", points: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.1 }] },
  ];
  for (const shape of shapes) {
    const cut = cutGarment(P.draft(undefined, { density: 0.15, cut: {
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
  const block = P.patch({
    id: "pad", grain: { x: 1, y: 0 }, allowance: 0, coverage, placement,
    shape: { type: "strip", width: 0.06, length: 0.1 },
  });
  const fabric = F.declare({ preset: "interlock", thickness: 0.001 });
  const garment = G.draft(undefined, { id: "bandage", parts: [block], density: fabric.density });
  const cut = cutGarment(garment);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(block.coverage, coverage);
  const positions = [0,0,0, 1,0,0, 1,1,0, 0,1,0];
  const fit = archetypeFamilyCompiler.model.product(D.draft(undefined, {
    id: "stand", coverage: block.coverage,
    wearer: {
      type: "surface", positions, indices: [0,1,2, 0,2,3],
      joints: { base: { x: 0, y: 0, z: 0 }, side: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
    },
    layers: [D.layer({
      garment, fabric, id: "bandage", color: "#aa9988", clearance: 0.002, stretch: 0.05,
      at: { x: 0, y: 0, z: 0 },
    })],
  }), { type: "fit" });
  assert.ok(fit.success, fit.success ? "" : JSON.stringify(fit.errors));
  const report = fit.value.update(positions, [new Float32Array(fit.value.layers[0]!.positions.length)], true);
  assert.ok(report.success, JSON.stringify(report));
  assert.ok(nclose(report.regions[0]!.required, 0.0024, 1e-8));
  assert.equal(report.regions[0]!.uncovered, 0);
  assert.equal(report.regions[0]!.unresolved, 0);
  assert.deepEqual(cut.value.placements.pad!.translation, placement.translation);
  assert.ok(cut.value.topology!.rims[0]!.names.every((name) => name === "pad.rim"));
});

it("reports a star without recessed valleys", () => {
  const patch = P.patch({ id: "badge", grain: { x: 1, y: 0 }, allowance: 0,
    shape: { type: "star", radius: 0.03, inner: 0.04, tips: 6 } });
  const cut = cutGarment(G.draft(undefined, { id: "mark", parts: [patch], density: 0.1 }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("badge.inner")));
});

it("rejects a fractional tip count before laying out a star", () => {
  const cut = cutGarment(P.draft(undefined, { density: 0.2, cut: {
    id: "seal", grain: { x: 1, y: 0 }, allowance: 0,
    shape: { type: "star", radius: 0.05, inner: 0.02, tips: 4.5 },
  } }));
  assert.ok(!cut.success && cut.errors.some((e) => e.path.includes("seal.tips")));
});

import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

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
    if (shape.type === "star") assert.equal(cut.value.pattern.panels[0]!.edges.length, 10);
    if (shape.type === "disc") assert.ok(nclose(outline.grossArea, 0.00780361288, 1e-10));
  }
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

import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { scaled } from "../../internal/authored-measures/scaled";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeDetail as Detail } from "./AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "./AutoMovieArchetypeSketch";

type Dimension = "width" | "height";

function column(width: number, height: number, seed: number): IAutoMovieModelDeclaration<"top", Dimension> {
  return {
    id: "column", type: "model", name: "column",
    draw: { family: "column", seed, units: { width: "m", height: "m" }, fixed: { width, height } },
    parts: [{ id: "stone", color: "#bd9c73", roughness: 0.6, shape: {
      type: "box", width: { dimension: "width" }, height: { dimension: "height" }, depth: { dimension: "width" },
    } }],
    sites: [{ id: "top", at: { part: "stone", align: { y: "max" } } }],
    physics: { mass: 5, material: "wood" },
  };
}

test("lofts an unlisted column through symbolic cross sections at two aspect ratios", () => {
  const ring = (at: number, share: number) => {
    const x = scaled(share, { dimension: "width" } as const);
    const left = scaled(-share, { dimension: "width" } as const);
    return Sketch.section(scaled(at, { dimension: "height" } as const), [
      { point: [x, 0] }, { point: [0, x] }, { point: [left, 0] }, { point: [0, left] },
    ]);
  };
  const form = Sketch.loft([ring(-0.5, 0.5), ring(0, 0.35), ring(0.5, 0.5)]);
  for (const [width, height, seed] of [[0.4, 1, 29], [0.8, 0.5, 43]] as const) {
    const model = column(width, height, seed);
    const high = Detail.apply(model, { detail: "high", drawings: [{ part: "stone", form }] });
    assertArchetypeDetail(model, high);
    const compiled = prepareArchetype(high);
    const geometry = compiled.model.parts[0]!.geometry;
    assert.ok(geometry.type === "mesh");
    const p = geometry.mesh.positions;
    let radius: number = 0;
    for (let i: number = 0; i < p.length; i += 3)
      if (Math.abs(p[i + 1]!) <= 1e-12) radius = Math.max(radius, p[i]!);
    assert.ok(Math.abs(radius - width * 0.35) <= 1e-12);
    assert.ok(Math.abs(compiled.site("top").y - height / 2) <= 1e-12);
  }
});

function columnDrawings(): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IForm, Dimension>[] {
  const outline = (value: number) => ({ knots: [
    { site: "base", station: -0.5, value }, { site: "top", station: 0.5, value },
  ] });
  const pair = { positive: outline(0.5), negative: outline(-0.5) };
  return [
    Sketch.views({
      name: "shaft", axis: { type: "level", origin: null }, stations: [-0.5, 0.5],
      front: pair, side: pair, pole: "open",
      fullness: { type: "shoulder", shoulder: outline(Math.sqrt(2) - 1), departures: null },
    }),
    Sketch.sweep({
      correspondence: "parameter",
      spine: { points: [{ x: 0, y: -0.5, z: 0 }, { x: 0, y: 0.5, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
      stations: [{ at: 0, section: { type: "polygon", points: [
        { x: -0.4, y: -0.4 }, { x: 0.4, y: -0.4 }, { x: 0, y: 0.4 },
      ] } }],
    }),
    Sketch.bevel({ width: { dimension: "width" }, depth: 1, height: { dimension: "height" }, inset: 0.1 }),
    Sketch.mesh({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
      indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3], normals: null, uvs: null, skin: null,
    }),
  ];
}

for (const form of columnDrawings())
  test(`${form.type} preserves the column's rigid contract`, () => {
    const model = column(1, 1, 3);
    assertArchetypeDetail(model, Detail.apply(model, { detail: "high", drawings: [{ part: "stone", form }] }));
  });

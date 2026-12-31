import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { scaled } from "../../internal/authored-measures/scaled";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeDetail } from "./AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "./AutoMovieArchetypeSketch";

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

test("lofts an elliptic column with a quarter turn between its stations", () => {
  const ring = (at: number, scale: number, curve?: AutoMovieArchetypeSketch.ISection<Dimension>["curve"]) =>
    AutoMovieArchetypeSketch.section<Dimension>(scaled<Dimension>(at, { dimension: "height" }), [{
      center: { x: 0, y: 0 },
      radii: {
        x: scaled<Dimension>(scale, { dimension: "width" }),
        y: scaled<Dimension>(0.5 * scale, { dimension: "width" }),
      },
      from: 0, to: 360, start: { mark: "east" }, segments: 16,
    }], curve);
  const form = AutoMovieArchetypeSketch.loft([
    ring(-0.5, 0.5, { quarter: "start", segments: 3 }),
    ring(0.5, 0.25),
  ]);
  const model = column(0.4, 1, 29);
  const high = AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings: [{ part: "stone", form }] });
  assertArchetypeDetail(model, high);
  const geometry = prepareArchetype(high).model.parts[0]!.geometry;
  assert.ok(geometry.type === "mesh");
  // At 30 degrees the height is halfway up and the radius has closed by 1 - cos(30 degrees).
  const positions = geometry.mesh.positions;
  let reach = 0;
  for (let i = 0; i < positions.length; i += 3)
    if (Math.abs(positions[i + 1]!) <= 1e-12) reach = Math.max(reach, positions[i]!);
  assert.ok(Math.abs(reach - (0.1 + 0.05 * Math.sqrt(3))) < 1e-9);
});

test("lofts an unlisted column through symbolic cross sections at two aspect ratios", () => {
  const ring = (at: number, share: number) => {
    const x = scaled(share, { dimension: "width" } as const);
    const left = scaled(-share, { dimension: "width" } as const);
    return AutoMovieArchetypeSketch.section(scaled(at, { dimension: "height" } as const), [
      { point: [x, 0] }, { point: [0, x] }, { point: [left, 0] }, { point: [0, left] },
    ]);
  };
  const form = AutoMovieArchetypeSketch.loft([ring(-0.5, 0.5), ring(0, 0.35), ring(0.5, 0.5)]);
  for (const [width, height, seed] of [[0.4, 1, 29], [0.8, 0.5, 43]] as const) {
    const model = column(width, height, seed);
    const high = AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings: [{ part: "stone", form }] });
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
  return [
    AutoMovieArchetypeSketch.sweep({
      correspondence: "parameter",
      spine: { points: [{ x: 0, y: -0.5, z: 0 }, { x: 0, y: 0.5, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
      stations: [{ at: 0, section: { type: "polygon", points: [
        { x: -0.4, y: -0.4 }, { x: 0.4, y: -0.4 }, { x: 0, y: 0.4 },
      ] } }],
    }),
    AutoMovieArchetypeSketch.bevel({ width: { dimension: "width" }, depth: 1, height: { dimension: "height" }, inset: 0.1 }),
    AutoMovieArchetypeSketch.mesh({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
      indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3], normals: null, uvs: null, skin: null,
    }),
  ];
}

const WIDTH = { dimension: "width" } as const;
const HEIGHT = { dimension: "height" } as const;

/** Points that the surface shows on the column's only part, for two sizes of it. */
function drawn(form: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IForm, Dimension>): [number, number, number[][]][] {
  return ([[0.4, 1], [0.8, 0.5]] as const).map(([width, height]) => {
    const model = column(width, height, 5);
    const { detailed } = assertArchetypeDetail(model, AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings: [{ part: "stone", form }] }));
    const { geometry } = detailed[0]!;
    assert.ok(geometry.type === "mesh");
    const p = Array.from(geometry.mesh.positions);
    return [width, height, p.flatMap((_, i) => i % 3 ? [] : [p.slice(i, i + 3)])];
  });
}
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9;

test("padded blocks and tubes retain raw expressions and invalid measures for Geometry", () => {
  const block = { width: WIDTH, height: HEIGHT, depth: 0.2, round: 0.04, corner: -0.01 };
  assert.deepEqual(AutoMovieArchetypeSketch.padded<Dimension>(block), { type: "padded", ...block });
  const tube = {
    start: { x: 0, y: HEIGHT, z: 0 }, radius: 0.01, setback: -0.02,
    runs: [{ toward: { x: 3, y: 0, z: 0 }, length: WIDTH }],
  };
  assert.deepEqual(AutoMovieArchetypeSketch.tube<Dimension>(tube), { type: "tube", ...tube });
});

test("a padded block has sharp end corners once the inset consumes the corner radius", () => {
  for (const corner of [0.025, 0.03]) {
    const form = AutoMovieArchetypeSketch.padded<Dimension>({ width: WIDTH, height: HEIGHT, depth: 0.2, round: 0.03, corner });
    for (const [width, height, points] of drawn(form))
      for (const end of [-height / 2, height / 2])
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            assert.ok(points.some(([px, py, pz]) =>
              near(px!, x * (width / 2 - 0.03)) && near(py!, end) && near(pz!, z * 0.07)));
  }
});

test("a padded block may lie along X with corners of their own radius", () => {
  const form = AutoMovieArchetypeSketch.padded<Dimension>({ width: HEIGHT, height: WIDTH, depth: 0.2, along: "x", round: 0.02, corner: 0.05 });
  for (const [width, height, points] of drawn(form)) {
    const at = (x: number) => points.filter((point) => near(point[0]!, x));
    assert.ok(near(Math.max(...at(height / 2).map(([, y]) => y!)), width / 2 - 0.02));
    // Its corners turn about the same axes there, so 0.03 is left of their radius.
    for (const [, y, z] of at(height / 2))
      assert.ok(Math.abs(Math.hypot(Math.max(0, Math.abs(y!) - width / 2 + 0.05), Math.max(0, Math.abs(z!) - 0.05)) - 0.03) <= 1e-9);
    // Behind the rounded end the section has its whole size and corners of 0.05.
    const middle = at(height / 2 - 0.02);
    assert.ok(near(Math.max(...middle.map(([, y]) => y!)), width / 2) && near(Math.max(...middle.map(([, , z]) => z!)), 0.1));
    for (const [, y, z] of middle)
      assert.ok(Math.abs(Math.hypot(Math.max(0, Math.abs(y!) - width / 2 + 0.05), Math.max(0, Math.abs(z!) - 0.05)) - 0.05) <= 1e-9);
  }
});

test("a padded block fills its size, rounds its edges and rises to its crown", () => {
  const form = AutoMovieArchetypeSketch.padded<Dimension>({ width: WIDTH, height: 0.12, depth: scaled(0.5, WIDTH), round: 0.03, crown: 0.04 });
  for (const [width, , points] of drawn(form)) {
    const most = (axis: number, level: (y: number) => boolean) =>
      Math.max(...points.filter(([, y]) => level(y!)).map((point) => Math.abs(point[axis]!)));
    assert.ok(near(most(0, () => true), width / 2) && near(most(2, () => true), width / 4));
    // The top edge of the wall lies a crown under the top, inset by the radius of the edge.
    assert.ok(near(most(0, (y) => near(y, 0.02)), width / 2 - 0.03));
    assert.ok(near(most(0, (y) => near(y, -0.06)), width / 2 - 0.03));
    assert.ok(near(Math.max(...points.map(([, y]) => y!)), 0.06));
    assert.ok(most(0, (y) => near(y, 0.06)) < 0.02 * width);
  }
});

test("a tube keeps its radius along straight runs and round a bend", () => {
  const form = AutoMovieArchetypeSketch.tube<Dimension>({
    start: { x: 0, y: scaled(-0.5, HEIGHT), z: 0 }, radius: 0.01, setback: 0.05,
    runs: [{ toward: { x: 0, y: 1, z: 0 }, length: HEIGHT }, { toward: { x: 0.6, y: 0, z: 0.8 }, length: WIDTH }],
  });
  for (const [width, height, points] of drawn(form)) {
    const top = height / 2;
    for (const [x, y, z] of points as [number, number, number][]) {
      const out = 0.6 * x + 0.8 * z;
      const side = 0.8 * x - 0.6 * z;
      // Distance from the axis: the upright, the level run or the arc of 0.05 between them.
      const away = y <= top - 0.05 ? Math.hypot(out, side) : out >= 0.05 ? Math.hypot(y - top, side)
        : Math.hypot(Math.hypot(out - 0.05, y - top + 0.05) - 0.05, side);
      assert.ok(Math.abs(away - 0.01) <= 0.001, `${away} at ${[x, y, z]}`);
      assert.ok(out <= width + 1e-9);
    }
    assert.ok(points.some(([x, y]) => near(x!, 0.6 * width) && near(y!, top + 0.01)));
  }
});

for (const form of columnDrawings())
  test(`${form.type} preserves the column's rigid contract`, () => {
    const model = column(1, 1, 3);
    assertArchetypeDetail(model, AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings: [{ part: "stone", form }] }));
  });

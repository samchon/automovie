import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartCage,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeSketch } from "./AutoMovieArchetypeSketch";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const PORT = {
  frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
  accepts: "both",
} as const;

const BOX = {
  type: "box",
  width: 0.4,
  height: 0.6,
  depth: 0.2,
} as const;

let compiler: AutoMovieCompiler;
let sequence = 0;

beforeAll((): void => {
  compiler = new AutoMovieCompiler();
});
afterAll((): void => {
  compiler.close();
});

function leaf(drawing: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: BOX,
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: { base: PORT },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

function meshOf(
  part: IAutoMoviePartLeaf,
  options: Omit<IAutoMoviePartUse, "part"> = {},
): IAutoMovieMesh {
  const id = `sketch-${++sequence}`;
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part, { detail: "high", ...options }))),
  );
  const partId = publication.model.parts[0]!.id;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }),
  );
  try {
    return requireArchetypeFixture(reader.read({ type: "mesh", part: partId, state: {} })).mesh;
  } finally {
    reader.close();
  }
}

function at(points: ArrayLike<number>, axis: "x" | "y" | "z"): number[] {
  const index = axis === "x" ? 0 : axis === "y" ? 1 : 2;
  const values: number[] = [];
  for (let i = 0; i < points.length; i += 3) values.push(points[i + index]!);
  return values;
}

test("sketch builders preserve payloads and symbolic stations", (): void => {
  const outline = [
    { point: [-0.1, -0.1] as const, corner: true },
    { point: [0.1, -0.1] as const, corner: true },
    { point: [0.1, 0.1] as const, corner: true },
    { point: [-0.1, 0.1] as const, corner: true },
  ];
  const station: IAutoMovieModelDeclaration.IExpression<"height"> = {
    operator: "*",
    left: 0.5,
    right: { dimension: "height" },
  };
  assert.deepEqual(AutoMovieArchetypeSketch.section<"height">(station, outline), { station, outline });
  const curved = AutoMovieArchetypeSketch.section<"height">(station, outline, { quarter: "start", segments: 3 });
  assert.deepEqual(curved.curve, { quarter: "start", segments: 3 });
  const form = AutoMovieArchetypeSketch.loft([
    AutoMovieArchetypeSketch.section<"height">(station, outline),
    AutoMovieArchetypeSketch.section<"height">({ dimension: "height" }, outline),
  ]);
  assert.deepEqual(form, {
    type: "loft",
    name: "profile",
    axis: { type: "level", origin: null },
    loops: [{ name: "outer", sections: [
      AutoMovieArchetypeSketch.section<"height">(station, outline),
      AutoMovieArchetypeSketch.section<"height">({ dimension: "height" }, outline),
    ] }],
  });
  const sweep = {
    correspondence: "parameter" as const,
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
    stations: [{ at: 0, section: { type: "polygon" as const, points: [
      { x: -0.1, y: -0.1 }, { x: 0.1, y: -0.1 }, { x: 0, y: 0.1 },
    ] } }],
  };
  assert.deepEqual(AutoMovieArchetypeSketch.sweep(sweep), { type: "sweep", sweep });
  const profile = [{ x: 0.25, y: 0 }, { x: 0.25, y: 0.6 }];
  assert.deepEqual(AutoMovieArchetypeSketch.revolve(profile), { type: "revolve", profile });
  assert.deepEqual(AutoMovieArchetypeSketch.revolve(profile, { from: 0, to: 90 }), {
    type: "revolve", profile, arc: { from: 0, to: 90 },
  });
  const bevel = { width: 0.4, height: 0.6, depth: 0.2, inset: 0.04 };
  assert.deepEqual(AutoMovieArchetypeSketch.bevel(bevel), { type: "bevel", ...bevel });
  const padded = { width: 0.4, height: 0.6, depth: 0.2, round: 0.02, corner: 0.01 };
  assert.deepEqual(AutoMovieArchetypeSketch.padded(padded), { type: "padded", ...padded });
  const tube = {
    start: { x: 0, y: 0, z: 0 },
    radius: 0.02,
    runs: [{ toward: { x: 1, y: 0, z: 0 }, length: 0.3 }],
  };
  assert.deepEqual(AutoMovieArchetypeSketch.tube(tube), { type: "tube", ...tube });
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.3, 0, 0, 0, 0.2, 0, 0, 0, 0.1],
    indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3],
    normals: null,
    uvs: null,
    skin: null,
  };
  const body = { form: AutoMovieArchetypeSketch.mesh(mesh), offset: { x: 0.2 } };
  assert.deepEqual(AutoMovieArchetypeSketch.group([body]), { type: "group", bodies: [body] });
  assert.deepEqual(AutoMovieArchetypeSketch.mesh(mesh), { type: "mesh", mesh });
});

test("sketch loft, bevel and tube compile high drawings in rotated and mirrored uses", (): void => {
  const outline = [
    { point: [-0.1, -0.1] as const, corner: true },
    { point: [0.1, -0.1] as const, corner: true },
    { point: [0.1, 0.1] as const, corner: true },
    { point: [-0.1, 0.1] as const, corner: true },
  ];
  const loft = AutoMovieArchetypeSketch.loft<"height">([
    AutoMovieArchetypeSketch.section<"height">(0, outline),
    AutoMovieArchetypeSketch.section<"height">({ dimension: "height" }, outline),
  ]);
  const draw: IAutoMovieModelDraw = {
    family: "sketch-loft-symbolic",
    units: { height: "m" },
    fixed: { height: 0.6 },
  };
  const mesh = meshOf(leaf(loft), { draw });
  const ys = at(mesh.positions, "y");
  assert.ok(Math.min(...ys) <= -1e-9 && Math.max(...ys) >= 1e-9);
  assert.ok(Math.max(...ys) <= 0.3 + 1e-6 && Math.min(...ys) >= -0.3 - 1e-6);
  const reflected = meshOf(leaf(loft), { mirror: "x", draw });
  assert.ok(reflected.positions.length > 0);
  const beveled = meshOf(leaf(AutoMovieArchetypeSketch.bevel({ width: 0.4, height: 0.6, depth: 0.2, inset: 0.02 })));
  assert.equal(new Set(at(beveled.positions, "x").map((value) => value.toFixed(6))).size > 2, true);
  const bent = meshOf(leaf(AutoMovieArchetypeSketch.tube({
    start: { x: 0, y: 0, z: 0 },
    radius: 0.02,
    runs: [{ toward: { x: 1, y: 0, z: 0 }, length: 0.3 }],
  })));
  assert.ok(bent.positions.length > 0);
  const rotated = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "rig",
      uses: {
        rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          mount: {
            frame: {
              type: "turns",
              xyz: [0, 0, 0],
              turns: [{ axis: "z", degrees: 90 }],
            },
            accepts: "both",
          },
        })),
        part: AutoMovieArchetypePart.use(leaf(loft), { detail: "high", draw }),
      },
      joins: {
        mount: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("rig", "mount"),
          AutoMovieArchetypePart.ref("part", "base"),
        ),
      },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  assert.ok(rotated.bounds !== null);
  assertNear(rotated.bounds.size.x, 0.6, "rotated sketch box height along X");
  assertNear(rotated.bounds.size.y, 0.4, "rotated sketch box width along Y");
});

test("sketch cage, web and cover construct surface declarations unchanged", (): void => {
  const cage: IAutoMoviePartCage = {
    vertices: {
      a: [0, 0, 0], b: [1, 0, 0], c: [1, 1, 0], d: [0, 1, 0],
      e: [0, 0, 1], f: [1, 0, 1], g: [1, 1, 1], h: [0, 1, 1],
    },
    faces: {
      bottom: ["d", "c", "b", "a"],
      top: ["e", "f", "g", "h"],
    },
    deviation: 0.001,
  };
  assert.deepEqual(AutoMovieArchetypeSketch.cage(cage), cage);
  const web: AutoMovieArchetypeSketch.IWeb<"lift"> = {
    material: "fabric",
    lines: [
      [{ at: AutoMovieArchetypePart.ref("a", "base"), offset: [0, { dimension: "lift" }, 0] }],
      [{ at: AutoMovieArchetypePart.ref("b", "base") }],
    ],
  };
  assert.deepEqual(AutoMovieArchetypeSketch.web<"lift">(web), web);
  const cover = {
    material: "fabric",
    parts: ["crown"],
    meridians: 4,
    smooth: true as const,
  };
  assert.deepEqual(AutoMovieArchetypeSketch.cover(cover), cover);
});

test("sketch faulty mesh payload passes unchanged and reports a finding", (): void => {
  const bad: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.3, 0, 0, 0, 0.2, 0],
    indices: [0, 1, 9],
    normals: null,
    uvs: null,
    skin: null,
  };
  const part = leaf(AutoMovieArchetypeSketch.mesh(bad));
  const drawing = part.drawing;
  assert.ok(drawing && drawing.type === "mesh");
  assert.deepEqual(drawing.mesh, bad);
  const result = compiler.model.compile(AutoMovieArchetypePart.model("sketch-faulty", AutoMovieArchetypePart.use(part, { detail: "high" })));
  assert.equal(result.success, false);
});

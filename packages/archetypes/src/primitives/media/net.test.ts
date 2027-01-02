import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShapePattern,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartYield,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeCushion, AutoMovieArchetypeNet } from "./index";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type OutlinePoint = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  string
>;
type Family = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelShapePattern.IFamily,
  string
>;

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const OUTLINE: readonly OutlinePoint[] = [
  { x: -0.5, y: -0.5 },
  { x: 0.5, y: -0.5 },
  { x: 0.5, y: 0.5 },
  { x: -0.5, y: 0.5 },
];

const DENSITY = {
  material: "fabric",
  color: "#808080",
  roughness: 0.5,
  weight: { type: "density" as const, kgPerM3: 100 },
} as const;

const MEASURED = {
  material: "fabric",
  color: "#808080",
  roughness: 0.5,
  weight: { type: "measured" as const, kg: 0.2 },
} as const;

const SQUEEZE: Extract<IAutoMoviePartYield, { readonly type: "squeeze" }> = {
  type: "squeeze",
  area: 0.03,
  readings: [
    { load: 50, depth: 0.02 },
    { load: 120, depth: 0.05 },
  ],
  greatest: 0.05,
  source: "ISO 2439",
};

function families(pitch: number): readonly Family[] {
  return [
    { along: { x: 0, y: 1 }, pitch },
    { along: { x: 1, y: 0 }, pitch },
  ];
}

function stiffNet(
  lines: readonly Family[],
  pins?: AutoMovieArchetypeNet.Pins,
  matter: AutoMovieArchetypeNet.IBase["matter"] = DENSITY,
): IAutoMoviePartAssembly {
  return AutoMovieArchetypeNet.part({
    matter,
    outline: OUTLINE,
    twine: 0.002,
    families: lines,
    backing: 0.003,
    ...(pins === undefined ? {} : { pins }),
  });
}

function near(actual: number, expected: number, what: string, tolerance: number = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual} instead of ${expected}`);
}

function sceneOf(net: IAutoMoviePart): IAutoMovieModel {
  requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("net-scene", AutoMovieArchetypePart.use(net))]));
  return requireArchetypeFixture(
    compiler.model.product(
      { target: "part-model", id: "net-scene" },
      { type: "scene" },
    ),
  );
}

function strandPointCount(net: IAutoMoviePart): number {
  const scene = sceneOf(net);
  const strands = scene.parts.filter(({ id }) => id.includes("strands"));
  assert.ok(strands.length > 0, "net draws strands");
  let count = 0;
  for (const part of strands) {
    assert.ok(part.geometry.type === "mesh", part.id);
    count += part.geometry.mesh.positions.length;
  }
  return count;
}

test("net stiff panel carries the mass and one collider, with a base and optional pins", () => {
  const result = readPartProducts(
    compiler,
    stiffNet(families(0.2), { anchor: [0, 0.5] }),
  );
  assert.deepEqual(result.errors, []);
  near(result.weight?.mass ?? 0, 0.3, "net mass");
  assert.ok(result.bounds, "net bounds");
  assertTriple(
    [result.bounds.size.x, result.bounds.size.y, result.bounds.size.z],
    [1, 1, 0.003],
    "net panel extents",
    1e-6,
  );
  const solidIds = Object.keys(result.solids ?? {});
  assert.equal(solidIds.length, 1);
  assert.ok(solidIds[0]?.includes("panel"));
  assert.equal(result.solids?.[solidIds[0]!]?.length, 1);
  assert.deepEqual(result.yields, {});
  assertTriple(result.ports?.base?.xyz ?? [0, 0, 0], [0, 0, 0], "stiff net base");
  assert.ok(result.ports?.anchor);
  assertTriple(result.ports?.anchor.xyz ?? [0, 0, 0], [0, 0.5, 0], "stiff net pin");
});

test("net strand count changes with a family gap while mass and collider stay", () => {
  const coarse = stiffNet(families(0.2));
  const fine = stiffNet(families(0.1));
  assert.ok(strandPointCount(fine) > strandPointCount(coarse));
  const first = readPartProducts(compiler, coarse);
  const second = readPartProducts(compiler, fine);
  assert.deepEqual(first.errors, []);
  assert.deepEqual(second.errors, []);
  near(first.weight?.mass ?? 0, 0.3, "coarse mass");
  near(second.weight?.mass ?? 0, first.weight?.mass ?? 0, "fine mass");
  assert.equal(Object.keys(first.solids ?? {}).length, 1);
  assert.equal(Object.keys(second.solids ?? {}).length, 1);
  assert.equal(Object.values(second.solids ?? {})[0]?.length, 1);
  assert.ok(first.bounds && second.bounds);
  near(second.bounds.size.x, first.bounds.size.x, "width");
  near(second.bounds.size.y, first.bounds.size.y, "height");
  near(second.bounds.size.z, first.bounds.size.z, "backing");
});

test("net allocated zero density weighs nothing and keeps its collider", () => {
  const result = readPartProducts(
    compiler,
    stiffNet(families(0.2), undefined, {
      ...DENSITY,
      weight: { type: "allocated", density: 0 },
    }),
  );
  assert.deepEqual(result.errors, []);
  assert.ok(result.masses !== null);
  const mass = Object.values(result.masses ?? {}).reduce((sum, weight) => sum + weight, 0);
  assert.equal(mass, 0);
  const solidIds = Object.keys(result.solids ?? {});
  assert.equal(solidIds.length, 1);
  assert.equal(result.solids?.[solidIds[0]!]?.length, 1);
  assert.ok(result.bounds);
  assertTriple(
    [result.bounds.size.x, result.bounds.size.y, result.bounds.size.z],
    [1, 1, 0.003],
    "weightless panel extents",
    1e-6,
  );
});

test("net limp panel is held at its joined pins and carries its strands", () => {
  const net = AutoMovieArchetypeNet.part({
    matter: MEASURED,
    outline: OUTLINE,
    twine: 0.002,
    families: families(0.2),
    backing: 0.003,
    limp: { fabric: { bending: 0.001 }, along: "x", open: 0.5, source: "test" },
    pins: { left: [-0.5, 0.5], right: [0.5, 0.5] },
  });
  const rail = AutoMovieArchetypePart.frame({
    leftPin: {
      frame: {
        type: "facing",
        xyz: [-0.5, 0.5, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
    rightPin: {
      frame: {
        type: "facing",
        xyz: [0.5, 0.5, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
  });
  const joined = AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: { rail: AutoMovieArchetypePart.use(rail), net: AutoMovieArchetypePart.use(net) },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "leftPin"), AutoMovieArchetypePart.ref("net", "left")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "rightPin"), AutoMovieArchetypePart.ref("net", "right")),
    },
    ports: { left: AutoMovieArchetypePart.ref("net", "left"), right: AutoMovieArchetypePart.ref("net", "right") },
  });
  const result = readPartProducts(compiler, joined);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(Object.keys(result.ports ?? {}).sort(), ["left", "right"]);
  const entries = Object.entries(result.yields ?? {});
  assert.equal(entries.length, 1);
  const [panelId, law] = entries[0]!;
  assert.ok(law?.type === "sheet");
  assert.equal(law.held.length, 2);
  assert.equal(law.carries?.length, 1);
  assert.notEqual(law.carries?.[0], panelId);
  assert.ok(law.carries?.[0]?.includes("strands"));
  assert.equal(Object.keys(result.solids ?? {}).length, 1);
  assert.ok(Object.values(result.looks ?? {}).some(({ opacity }) => opacity === 0));

  const stiff = readPartProducts(compiler, stiffNet(families(0.2)));
  assert.deepEqual(stiff.yields, {});
  assert.equal(Object.keys(stiff.solids ?? {}).length, 1);
});

test("net composes a padded mat with a mesh panel", () => {
  const cushion = AutoMovieArchetypeCushion.part({
    matter: MEASURED,
    width: 0.5,
    height: 0.1,
    depth: 0.4,
    round: 0.2,
    yields: SQUEEZE,
  });
  const net = stiffNet(families(0.2));
  const composition = AutoMovieArchetypePart.assemble({
    base: "pad",
    uses: { pad: AutoMovieArchetypePart.use(cushion), net: AutoMovieArchetypePart.use(net) },
    joins: { net: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pad", "base"), AutoMovieArchetypePart.ref("net", "base")) },
    ports: { pad: AutoMovieArchetypePart.ref("pad", "base") },
  });
  const result = readPartProducts(compiler, composition);
  assert.deepEqual(result.errors, []);
  assert.equal(Object.keys(result.solids ?? {}).length, 2);
  near(result.weight?.mass ?? 0, 0.5, "mat and net mass");
  assert.ok(result.ports?.pad);
});

test("net accepts direct edge-pin ports on its panel", () => {
  const direct = AutoMovieArchetypeNet.part({
    matter: DENSITY,
    outline: OUTLINE,
    twine: 0.002,
    families: families(0.2),
    backing: 0.003,
    pins: {
      edge: {
        frame: {
          type: "facing",
          xyz: [0, 0.5, 0],
          out: [0, 1, 0],
          along: [-1, 0, 0],
        },
        edgeRun: { from: [-0.5, 0, 0], to: [0.5, 0, 0] },
      },
    },
  });
  const result = readPartProducts(compiler, direct);
  assert.deepEqual(result.errors, []);
  assertTriple(result.ports?.edge?.xyz ?? [0, 0, 0], [0, 0.5, 0], "net edge pin");
});

test("net resolves symbolic spacing and follows mirrored and rotated uses", () => {
  const pitch: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "pitch" };
  const net = AutoMovieArchetypeNet.part({
    matter: DENSITY,
    outline: OUTLINE,
    twine: 0.002,
    families: [
      { along: { x: 0, y: 1 }, pitch },
      { along: { x: 1, y: 0 }, pitch },
    ],
    backing: 0.003,
    pins: { anchor: [0.2, 0.5] },
  });
  const symbolic = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(net, {
      draw: AutoMovieArchetypeDraw.draw<"pitch">({
        family: "net-symbolic",
        units: { pitch: "m" },
        fixed: { pitch: 0.2 },
      }),
    }),
  );
  assert.deepEqual(symbolic.errors, []);
  assertTriple(symbolic.ports?.anchor?.xyz ?? [0, 0, 0], [0.2, 0.5, 0], "symbolic net pin");
  assert.ok(symbolic.bounds);

  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "net",
      uses: { net: AutoMovieArchetypePart.use(stiffNet(families(0.2), { anchor: [0.2, 0.5] }), { mirror: "x" }) },
      joins: {},
      ports: { anchor: AutoMovieArchetypePart.ref("net", "anchor") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports?.anchor?.xyz ?? [0, 0, 0], [-0.2, 0.5, 0], "mirrored net pin");

  const rotated = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] },
            accepts: "both",
          },
        })),
        net: AutoMovieArchetypePart.use(stiffNet(families(0.2), { anchor: [0.2, 0.5] })),
      },
      joins: { net: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("net", "base")) },
      ports: { anchor: AutoMovieArchetypePart.ref("net", "anchor") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  // panel.base faces +Z (along +X); root.mount turns +Y by +90 deg about Z, so [0.2, 0.5, 0] maps to [0, 0.2, -0.5].
  assertTriple(rotated.ports?.anchor?.xyz ?? [0, 0, 0], [0, 0.2, -0.5], "rotated net pin");
});

test("net preserves faulty panel and look values for compiler findings", () => {
  const faulty = AutoMovieArchetypeNet.part({
    matter: { ...MEASURED, opacity: -1, roughness: -0.5 },
    outline: OUTLINE,
    twine: 0.002,
    families: families(0.2),
    backing: 0.003,
  });
  const result = readPartProducts(compiler, faulty);
  const faults = result.errors
    .filter(({ path }) => path.endsWith("element.opacity") || path.endsWith("element.roughness"))
    .map(({ kind, path, value }) => ({
      kind,
      field: path.endsWith("element.opacity") ? "opacity" : "roughness",
      value,
    }));
  assert.ok(faults.some(({ kind, field, value }) => kind === "range" && field === "opacity" && value === -1));
  assert.ok(faults.some(({ kind, field, value }) => kind === "range" && field === "roughness" && value === -0.5));
  assert.ok(result.bounds);
});

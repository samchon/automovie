import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartYield,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeContact } from "../physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCord, AutoMovieArchetypeSheet } from "./index";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

type Triple = readonly [number, number, number];
type Quad = readonly [number, number, number, number];

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const OUTLINE = [
  { x: -0.3, y: -0.2 },
  { x: 0.3, y: -0.2 },
  { x: 0.3, y: 0.2 },
  { x: -0.3, y: 0.2 },
] as const;

const MATTER = {
  material: "fabric",
  color: "#808080",
  roughness: 0.5,
  weight: { type: "measured" as const, kg: 0.2 },
} as const;

const FABRIC = { bending: 0.001 } as const;

const CORD_YIELD: Extract<IAutoMoviePartYield, { readonly type: "cord" }> = {
  type: "cord",
  matter: {
    stretch: 5000,
    bend: 1e-4,
    twist: 1e-4,
    damping: 0.05,
    source: "test",
  },
};

function sheet(pins: AutoMovieArchetypeSheet.Pins): IAutoMoviePartLeaf {
  return AutoMovieArchetypeSheet.part({
    matter: MATTER,
    outline: OUTLINE,
    thickness: 0.002,
    fabric: FABRIC,
    along: "x",
    open: 0.4,
    source: "test",
    pins,
  });
}

function nearQuad(actual: readonly number[] | undefined, expected: Quad, what: string): void {
  assert.ok(actual !== undefined, what);
  expected.forEach((value, i) =>
    assert.ok(Math.abs(actual[i]! - value) < 1e-9, `${what}: [${actual.join(", ")}]`),
  );
}

function heldPositions(
  result: ReturnType<typeof readPartProducts>,
  held: readonly string[],
): readonly Triple[] {
  return held.map((id) => {
    const site = result.sites?.find((one) => one.id === id);
    assert.ok(site, `missing held site ${id}`);
    const { x, y, z } = site.frame.translation;
    return [x, y, z] as const;
  });
}

test("sheet point pins hold only the joined pins and keep their middle-surface frames", () => {
  const leaf = sheet({ left: [-0.3, 0.2], right: [0.3, 0.2], free: [0, 0] });
  const rail = AutoMovieArchetypePart.frame({
    left: {
      frame: {
        type: "facing",
        xyz: [-0.3, 0.2, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
    right: {
      frame: {
        type: "facing",
        xyz: [0.3, 0.2, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
  });
  const joined = AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: { rail: AutoMovieArchetypePart.use(rail), sheet: AutoMovieArchetypePart.use(leaf) },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "left"), AutoMovieArchetypePart.ref("sheet", "left")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "right"), AutoMovieArchetypePart.ref("sheet", "right")),
    },
    ports: {
      left: AutoMovieArchetypePart.ref("sheet", "left"),
      right: AutoMovieArchetypePart.ref("sheet", "right"),
      free: AutoMovieArchetypePart.ref("sheet", "free"),
    },
  });
  const result = readPartProducts(compiler, joined);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(Object.keys(result.ports ?? {}).sort(), ["free", "left", "right"]);
  assertTriple(result.ports?.left.xyz ?? [0, 0, 0], [-0.3, 0.2, 0], "left pin");
  assertTriple(result.ports?.right.xyz ?? [0, 0, 0], [0.3, 0.2, 0], "right pin");
  assertTriple(result.ports?.free.xyz ?? [0, 0, 0], [0, 0, 0], "free pin");
  for (const pin of ["free", "left", "right"])
    nearQuad(result.ports?.[pin]?.xyzw, [Math.SQRT1_2, 0, 0, Math.SQRT1_2], pin);
  const yields = Object.values(result.yields ?? {});
  assert.equal(yields.length, 1);
  const law = yields[0];
  assert.ok(law?.type === "sheet");
  assert.equal(law.held.length, 2);
  const positions = [...heldPositions(result, law.held)].sort((a, b) => a[0] - b[0]);
  assert.deepEqual(positions, [
    [-0.3, 0.2, 0],
    [0.3, 0.2, 0],
  ]);
  assert.deepEqual(law.fabric, FABRIC);
  assert.equal(law.along, "x");
  assert.equal(law.open, 0.4);
  assert.equal(law.source, "test");
});

test("sheet direct edge pin holds its stated run through the port frame and edgeRun", () => {
  const leaf = sheet({
    upper: {
      frame: {
        type: "facing",
        xyz: [0, 0.2, 0],
        out: [0, 1, 0],
        along: [-1, 0, 0],
      },
      edgeRun: { from: [-0.3, 0, 0], to: [0.3, 0, 0] },
    },
  });
  const edgeFrame = {
    type: "facing" as const,
    xyz: [0, 0.2, 0] as const,
    out: [0, 1, 0] as const,
    along: [-1, 0, 0] as const,
  };
  const rail = AutoMovieArchetypePart.frame(
    { tie: { frame: edgeFrame, accepts: "both" } },
    {
      top: AutoMovieArchetypeContact.of({
        frame: edgeFrame,
        shape: { type: "edge", length: 0.6 },
      }),
    },
  );
  const joined = AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: { rail: AutoMovieArchetypePart.use(rail), sheet: AutoMovieArchetypePart.use(leaf) },
    joins: { hold: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "tie"), AutoMovieArchetypePart.ref("sheet", "upper")) },
    ports: { upper: AutoMovieArchetypePart.ref("sheet", "upper") },
    sites: { top: AutoMovieArchetypePart.ref("rail", "top") },
  });
  const result = readPartProducts(compiler, joined);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(Object.keys(result.ports ?? {}), ["upper"]);
  assertTriple(result.ports?.upper.xyz ?? [0, 0, 0], [0, 0.2, 0], "upper pin");
  nearQuad(result.ports?.upper.xyzw, [0, 1, 0, 0], "upper pin frame");
  const law = Object.values(result.yields ?? {})[0];
  assert.ok(law?.type === "sheet");
  assert.deepEqual(law.held, ["sheet:upper"]);
  const site = result.sites?.find(({ id }) => id === "top");
  assert.ok(site?.surface?.type === "line");
  const points = site.surface.points
    .map(({ x, y, z }): Triple => [x, y, z])
    .sort((a, b) => a[0] - b[0]);
  assert.equal(points.length, 2);
  assertTriple(points[0]!, [-0.3, 0, 0], "upper left corner");
  assertTriple(points[1]!, [0.3, 0, 0], "upper right corner");

  const middle = sheet({ middle: [0, 0.2] });
  const pointRail = AutoMovieArchetypePart.frame({
    top: {
      frame: {
        type: "facing",
        xyz: [0, 0.2, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
  });
  const pointJoined = AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: { rail: AutoMovieArchetypePart.use(pointRail), sheet: AutoMovieArchetypePart.use(middle) },
    joins: { hold: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "top"), AutoMovieArchetypePart.ref("sheet", "middle")) },
  });
  const pointResult = readPartProducts(compiler, pointJoined);
  assert.deepEqual(pointResult.errors, []);
  const pointLaw = Object.values(pointResult.yields ?? {})[0];
  assert.ok(pointLaw?.type === "sheet");
  assert.equal(pointLaw.held.length, 1);
  const pointSite = pointResult.sites?.find(({ id }) => id === pointLaw.held[0]);
  assert.ok(pointSite?.surface?.type === "point");
  assertTriple(
    [
      pointSite.frame.translation.x,
      pointSite.frame.translation.y,
      pointSite.frame.translation.z,
    ],
    [0, 0.2, 0],
    "point pin hold",
  );
});

test("sheet loose stays unheld without ports and keeps its drape law", () => {
  const leaf = AutoMovieArchetypeSheet.loose({
    matter: MATTER,
    outline: OUTLINE,
    thickness: 0.002,
    fabric: FABRIC,
    along: "x",
    open: 0.4,
    source: "test",
  });
  const result = readPartProducts(compiler, leaf);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.ports, {});
  const law = Object.values(result.yields ?? {})[0];
  assert.ok(law?.type === "sheet");
  assert.deepEqual(law.held, []);
  assert.deepEqual(law.fabric, FABRIC);
  assert.equal(law.source, "test");
});

test("sheet resolves symbolic sizes and follows mirrored and rotated uses", () => {
  const half: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "half" };
  const thick: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "thick" };
  const symbolic = AutoMovieArchetypeSheet.part({
    matter: MATTER,
    outline: [
      { x: -0.3, y: -0.2 },
      { x: 0.3, y: -0.2 },
      { x: 0.3, y: 0.2 },
      { x: -0.3, y: 0.2 },
    ],
    thickness: thick,
    fabric: FABRIC,
    along: "x",
    source: "test",
    pins: { left: [{ operator: "*", left: -1, right: half }, 0.2] },
  });
  const fixed = readPartProducts(
    compiler,
    AutoMovieArchetypePart.use(symbolic, {
      draw: AutoMovieArchetypeDraw.draw<"half" | "thick">({
        family: "sheet-symbolic",
        units: { half: "m", thick: "m" },
        fixed: { half: 0.3, thick: 0.002 },
      }),
    }),
  );
  assert.deepEqual(fixed.errors, []);
  assertTriple(fixed.ports?.left?.xyz ?? [0, 0, 0], [-0.3, 0.2, 0], "symbolic pin");

  const pinned = sheet({ center: [0, 0], tip: [0.3, 0] });
  const mirrored = readPartProducts(
    compiler,
    AutoMovieArchetypePart.assemble({
      base: "sheet",
      uses: { sheet: AutoMovieArchetypePart.use(pinned, { mirror: "x" }) },
      joins: {},
      ports: { tip: AutoMovieArchetypePart.ref("sheet", "tip") },
    }),
  );
  assert.deepEqual(mirrored.errors, []);
  assertTriple(mirrored.ports?.tip?.xyz ?? [0, 0, 0], [-0.3, 0, 0], "mirrored sheet pin");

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
        sheet: AutoMovieArchetypePart.use(pinned),
      },
      joins: { sheet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("sheet", "center")) },
      ports: { tip: AutoMovieArchetypePart.ref("sheet", "tip") },
    }),
  );
  assert.deepEqual(rotated.errors, []);
  assertTriple(rotated.ports?.tip?.xyz ?? [0, 0, 0], [0, 0.3, 0], "rotated sheet pin");
});

test("sheet preserves faulty values for compiler findings", () => {
  const faulty = AutoMovieArchetypeSheet.part({
    matter: { ...MATTER, opacity: -1, roughness: -0.5 },
    outline: OUTLINE,
    thickness: 0.002,
    fabric: FABRIC,
    along: "x",
    source: "test",
    pins: { center: [0, 0] },
  });
  const result = readPartProducts(compiler, faulty);
  const faults = result.errors
    .filter(({ path }) => path.endsWith("element.opacity") || path.endsWith("element.roughness"))
    .map(({ kind, path, value }) => ({
      kind,
      field: path.endsWith("element.opacity") ? "opacity" : "roughness",
      value,
    }));
  assert.deepEqual(faults, [
    { kind: "range", field: "opacity", value: -1 },
    { kind: "range", field: "roughness", value: -0.5 },
  ]);
  assert.equal(faulty.element.opacity, -1);
  assert.equal(faulty.element.roughness, -0.5);
});

test("sheet composes a banner with a cord hoist", () => {
  const rail = AutoMovieArchetypePart.frame({
    leftPin: {
      frame: {
        type: "facing",
        xyz: [-0.3, 0.2, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
    rightPin: {
      frame: {
        type: "facing",
        xyz: [0.3, 0.2, 0],
        out: [0, 0, 1],
        along: [1, 0, 0],
      },
      accepts: "both",
    },
    hoist: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
  });
  const banner = sheet({
    left: [-0.3, 0.2],
    right: [0.3, 0.2],
  });
  const cord = AutoMovieArchetypeCord.round({
    matter: MATTER,
    points: [[0, 0, 0], [0, -0.3, 0]],
    radius: 0.005,
    yields: CORD_YIELD,
  });
  const composition = AutoMovieArchetypePart.assemble({
    base: "rail",
    uses: {
      rail: AutoMovieArchetypePart.use(rail),
      banner: AutoMovieArchetypePart.use(banner),
      hoist: AutoMovieArchetypePart.use(cord),
    },
    joins: {
      left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "leftPin"), AutoMovieArchetypePart.ref("banner", "left")),
      right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "rightPin"), AutoMovieArchetypePart.ref("banner", "right")),
      hoist: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rail", "hoist"), AutoMovieArchetypePart.ref("hoist", "start")),
    },
  });
  const result = readPartProducts(compiler, composition);
  assert.deepEqual(result.errors, []);
  const yields = Object.values(result.yields ?? {});
  assert.equal(yields.length, 2);
  const sheetLaw = yields.find((one) => one.type === "sheet");
  const cordLaw = yields.find((one) => one.type === "cord");
  assert.ok(sheetLaw?.type === "sheet");
  assert.equal(sheetLaw.held.length, 2);
  assert.ok(cordLaw?.type === "cord");
  assert.equal(cordLaw.held.length, 1);
  assert.ok(Math.abs((result.weight?.mass ?? 0) - 0.4) < 1e-9);
  assert.equal(Object.keys(result.solids ?? {}).length, 2);
});

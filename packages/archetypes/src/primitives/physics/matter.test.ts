import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../assembly/AutoMovieArchetypeMeasure";
import type { IAutoMovieArchetypeSolid } from "../shapes/IAutoMovieArchetypeSolid";
import { AutoMovieArchetypeMatter } from "./AutoMovieArchetypeMatter";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const SHAPE = { type: "box", width: 0.1, height: 0.1, depth: 0.1 } as const;
const PORT = {
  frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
  accepts: "both",
} as const;

function cube(
  kind: AutoMovieArchetypeMatter.Kind,
  matter: IAutoMovieArchetypeSolid["matter"] = AutoMovieArchetypeMatter.weighed(kind),
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape: SHAPE, ...matter },
    ports: { base: PORT },
  });
}

function pair(
  make: (kind: AutoMovieArchetypeMatter.Kind) => IAutoMovieArchetypeSolid["matter"],
  totalKg?: number,
) {
  return AutoMovieArchetypePart.assemble({
    base: "oak",
    uses: { oak: AutoMovieArchetypePart.use(cube("oak", make("oak"))), steel: AutoMovieArchetypePart.use(cube("steel", make("steel"))) },
    joins: { steel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("oak", "base"), AutoMovieArchetypePart.ref("steel", "base")) },
    ...(totalKg === undefined ? {} : { totalKg }),
  });
}

function massesOf(result: ReturnType<typeof readPartProducts>): number[] {
  assert.deepEqual(result.errors, []);
  return Object.values(result.masses ?? {}).filter((mass) => mass > 0).sort((a, b) => a - b);
}

let compiler: AutoMovieCompiler;
beforeAll(() => {
  compiler = new AutoMovieCompiler();
});
afterAll(() => {
  compiler.close();
});

test("matter weighed cubes keep density, contact material and look", () => {
  for (const [kind, kg, material, color, roughness] of [
    ["oak", 0.75, "wood", "#a37e52", 0.7],
    ["steel", 7.85, "steel", "#8a8d91", 0.45],
  ] as const) {
    const result = readPartProducts(compiler, cube(kind));
    assert.deepEqual(result.errors, []);
    assert.ok(result.weight);
    assert.ok(Math.abs(result.weight.mass - kg) <= 1e-12, `${kind} mass ${result.weight.mass}`);
    const solids = Object.values(result.solids ?? {}).flat();
    assert.deepEqual(solids.map(({ material: actual }) => actual), [material]);
    const look = Object.values(result.looks ?? {})[0];
    assert.ok(look);
    assert.equal(look.color, color);
    assert.ok(Math.abs((look.roughness ?? NaN) - roughness) <= 1e-12);
  }
});

test("matter shared cubes divide a stated mass by relative density", () => {
  for (const [totalKg, expected] of [
    [8.6, [0.75, 7.85]],
    [17.2, [1.5, 15.7]],
  ] as const) {
    const masses = massesOf(readPartProducts(compiler, pair((kind) => AutoMovieArchetypeMatter.shared(kind), totalKg)));
    assert.equal(masses.length, 2);
    for (const [index, kg] of expected.entries())
      assert.ok(Math.abs(masses[index]! - kg) <= 1e-9, `${totalKg}: ${masses.join(", ")}`);
  }
  const matching = massesOf(readPartProducts(compiler, pair((kind) => AutoMovieArchetypeMatter.weighed(kind), 8.6)));
  assert.equal(matching.length, 2);
  for (const [index, kg] of [0.75, 7.85].entries())
    assert.ok(Math.abs(matching[index]! - kg) <= 1e-9, `weighed 8.6: ${matching.join(", ")}`);

  const residual = readPartProducts(compiler, pair((kind) => AutoMovieArchetypeMatter.weighed(kind), 17.2));
  assert.ok(residual.errors.some(({ kind, path, reason }) =>
    kind === "range" && path === "$.root.totalKg" && reason.includes("no allocated recipient"),
  ), JSON.stringify(residual.errors));
  const weighedMasses = Object.values(residual.masses ?? {}).filter((mass) => mass > 0).sort((a, b) => a - b);
  assert.equal(weighedMasses.length, 2);
  for (const [index, kg] of [0.75, 7.85].entries())
    assert.ok(Math.abs(weighedMasses[index]! - kg) <= 1e-9, `weighed 17.2: ${weighedMasses.join(", ")}`);
});

test("matter shared matter fits a multi-leaf solid", () => {
  const many: IAutoMovieArchetypeSolid.IMany<"floor" | "wall"> = {
    matter: AutoMovieArchetypeMatter.shared("oak"),
  };
  assert.equal(many.matter.weight.type, "allocated");
});

test("matter measured and drawn keep their mass rule and state invalid mass unchanged", () => {
  const measured = AutoMovieArchetypeMatter.measured({ material: "ceramic", color: "#112233", kg: 2.5 });
  assert.deepEqual(measured, {
    material: "ceramic",
    color: "#112233",
    weight: { type: "measured", kg: 2.5 },
  });
  assert.deepEqual(AutoMovieArchetypeMatter.drawn({ color: "#123456" }), {
    color: "#123456",
    weight: { type: "drawing" },
  });
  assert.deepEqual(AutoMovieArchetypeMatter.drawn(), { weight: { type: "drawing" } });

  const symbolic = AutoMovieArchetypeMatter.measured({
    material: "oak",
    kg: AutoMovieArchetypeMeasure.quantity<"mass">("mass"),
  });
  assert.deepEqual(symbolic.weight, { type: "measured", kg: { dimension: "mass" } });
  const use = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({ element: { shape: SHAPE, ...symbolic }, ports: { base: PORT } }),
    { draw: { family: "measured", units: { mass: "kg" }, fixed: { mass: 1.75 } } },
  );
  const read = readPartProducts(compiler, use);
  assert.deepEqual(read.errors, []);
  assert.ok(read.weight !== null && nclose(read.weight.mass, 1.75, 1e-12));

  const invalid = AutoMovieArchetypeMatter.measured({ material: "oak", kg: -2 });
  assert.deepEqual(invalid.weight, { type: "measured", kg: -2 });
  const fault = readPartProducts(
    compiler,
    AutoMovieArchetypePart.leaf({ element: { shape: SHAPE, ...invalid }, ports: { base: PORT } }),
  );
  assert.ok(fault.errors.some(({ kind, path, value }) =>
    kind === "range" && path.endsWith("element.weight.kg") && value === -2),
  JSON.stringify(fault.errors));
});

test("matter custom substance, layer, flight, bound and friction preserve measured data and sources", () => {
  const frictionPair = AutoMovieArchetypeMatter.frictionPair({
    against: "oak",
    static: AutoMovieArchetypeMeasure.quantity<"mu">("mu"),
    kinetic: 0.3,
    source: "own pull test, dry",
  });
  assert.deepEqual(frictionPair, {
    against: "oak",
    static: { dimension: "mu" },
    kinetic: 0.3,
    source: "own pull test, dry",
  });
  const substance = AutoMovieArchetypeMatter.substance({
    id: "cork",
    density: { value: 200, source: "supplier data sheet" },
    friction: [frictionPair],
    acoustic: "wood",
    appearance: { color: "#b08d62", roughness: 0.9, source: "look by eye" },
  });
  assert.equal(substance.id, "cork");
  assert.deepEqual(substance.density, { value: 200, source: "supplier data sheet" });
  assert.deepEqual(substance.friction, [frictionPair]);
  assert.deepEqual(substance.appearance, {
    color: "#b08d62",
    roughness: 0.9,
    source: "look by eye",
  });

  const coat = AutoMovieArchetypeMatter.surfaceLayer({
    type: "coat",
    order: 0,
    color: "#ff0000",
    roughness: 0.2,
    opacity: 0.9,
  });
  const cover = AutoMovieArchetypeMatter.surfaceLayer({
    type: "cover",
    order: 1,
    thickness: AutoMovieArchetypeMeasure.quantity<"wall">("wall"),
    substance: "rubber",
  });
  assert.deepEqual(coat, {
    type: "coat",
    order: 0,
    color: "#ff0000",
    roughness: 0.2,
    opacity: 0.9,
  });
  assert.deepEqual(cover, {
    type: "cover",
    order: 1,
    thickness: { dimension: "wall" },
    substance: "rubber",
  });

  const energy = AutoMovieArchetypeMeasure.quantity<"fracture">("fracture");
  assert.deepEqual(AutoMovieArchetypeMatter.flight({ outcome: { fracture: energy } }), {
    outcome: { fracture: energy },
  });
  assert.deepEqual(AutoMovieArchetypeMatter.fracture(energy), { outcome: { fracture: energy } });
  const bound = AutoMovieArchetypeMatter.massBound({ minimum: AutoMovieArchetypeMeasure.quantity<"floor">("floor"), source: "specification" });
  assert.deepEqual(bound, {
    type: "bound-mass",
    minimum: { dimension: "floor" },
    source: "specification",
  });

  const linked = AutoMovieArchetypePart.leaf({
    element: {
      shape: SHAPE,
      ...AutoMovieArchetypeMatter.measured({ substance, kg: AutoMovieArchetypeMeasure.quantity<"mass">("mass") }),
    },
    ports: { base: PORT },
    layers: [coat, cover],
  });
  const draw = {
    family: "physical",
    units: { mass: "kg", wall: "m", mu: "" },
    fixed: { mass: 1, wall: 0.002, mu: 0.6 },
  } as const;
  const read = readPartProducts(compiler, AutoMovieArchetypePart.use(linked, {
    draw,
    acoustic: "wood",
  }));
  assert.deepEqual(read.errors, []);
  assert.ok(read.weight !== null && read.weight.mass > 1);

  const bounded = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      shape: SHAPE,
      ...AutoMovieArchetypeMatter.measured({ material: "oak", kg: AutoMovieArchetypeMeasure.quantity<"mass">("mass") }),
    },
    ports: { base: PORT },
  }), {
    draw: {
      family: "bound",
      units: { mass: "kg", floor: "kg" },
      fixed: { mass: 1, floor: 3 },
    },
    correction: bound,
  });
  const corrected = readPartProducts(compiler, bounded);
  assert.deepEqual(corrected.errors, []);
  assert.ok(corrected.weight !== null && nclose(corrected.weight.mass, 3, 1e-12));

  const solver = new AutoMovieCompiler();
  try {
    const model = AutoMovieArchetypePart.model("physical", AutoMovieArchetypePart.use(linked, {
      draw,
      frictions: { ".": [frictionPair] },
    }));
    assert.ok(solver.parts.replace([model]).success);
    const source = { type: "reference", target: "part-model", id: "physical" } as const;
    const frictions = solver.model.product(source, { type: "frictions" });
    assert.ok(frictions.success, JSON.stringify(frictions));
    const rows = Object.values(frictions.value);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0], [{
      against: "oak",
      static: 0.6,
      kinetic: 0.3,
      source: "own pull test, dry",
    }]);
  } finally {
    solver.close();
  }
});

test("matter focus: invalid friction coefficients keep their source and role on the declaration", () => {
  const pair = AutoMovieArchetypeMatter.frictionPair({
    against: "oak",
    static: 0.4,
    kinetic: 0.9,
    source: "bad pair",
  });
  assert.equal(pair.kinetic, 0.9);
  assert.equal(pair.source, "bad pair");
  const use: IAutoMoviePartUse = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { shape: SHAPE, ...AutoMovieArchetypeMatter.measured({ material: "oak", kg: 1 }) },
      ports: { base: PORT },
    }),
    { frictions: { ".": [pair] } },
  );
  const solver = new AutoMovieCompiler();
  try {
    const model = AutoMovieArchetypePart.model("invalidPair", use);
    assert.ok(solver.parts.replace([model]).success);
    const source = { type: "reference", target: "part-model", id: "invalidPair" } as const;
    const friction = solver.model.product(source, { type: "frictions" });
    assert.ok(!friction.success);
    assert.ok(friction.errors.some(({ kind }) => kind === "range"), JSON.stringify(friction.errors));
  } finally {
    solver.close();
  }
});

test("matter measured mass follows mirrored and rotated parent uses", () => {
  const body = AutoMovieArchetypePart.leaf({
    element: { shape: SHAPE, ...AutoMovieArchetypeMatter.measured({ material: "oak", kg: 0.75 }) },
    ports: { root: PORT },
  });
  const mirrored = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body, { mirror: "x" }) },
    joins: {},
  });
  const rotated = AutoMovieArchetypePart.assemble({
    base: "base",
    uses: {
      base: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { shape: SHAPE, material: "oak", weight: { type: "measured", kg: 1 } },
        ports: {
          mount: {
            frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "y", degrees: 90 }] },
            accepts: "support",
          },
        },
      })),
      piece: AutoMovieArchetypePart.use(body),
    },
    joins: { mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("base", "mount"), AutoMovieArchetypePart.ref("piece", "root")) },
  });
  for (const assembly of [mirrored, rotated]) {
    const read = readPartProducts(compiler, assembly);
    assert.deepEqual(read.errors, []);
    assert.ok(read.masses !== null);
    const masses = Object.values(read.masses).filter((kg) => kg > 0);
    assert.ok(masses.some((kg) => nclose(kg, 0.75, 1e-12)), JSON.stringify(read.masses));
  }
});

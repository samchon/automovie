import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test } from "vitest";

import {
  AutoMovieArchetypeMatter,
  AutoMovieArchetypePart,
  type IAutoMovieArchetypeSolid,
} from "../index";
import { readPartProducts } from "../internal/test/part-changes/readPartProducts";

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
  for (const totalKg of [8.6, 17.2]) {
    const masses = massesOf(readPartProducts(compiler, pair((kind) => AutoMovieArchetypeMatter.weighed(kind), totalKg)));
    assert.equal(masses.length, 2);
    for (const [index, kg] of [0.75, 7.85].entries())
      assert.ok(Math.abs(masses[index]! - kg) <= 1e-9, `weighed ${totalKg}: ${masses.join(", ")}`);
  }
});

test("matter shared matter fits a multi-leaf solid", () => {
  const many: IAutoMovieArchetypeSolid.IMany<"floor" | "wall"> = {
    matter: AutoMovieArchetypeMatter.shared("oak"),
  };
  assert.equal(many.matter.weight.type, "allocated");
});

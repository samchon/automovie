import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCellFront } from "../../../../templates/architecture/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeGurney } from "../../../../templates/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeFoldingKnife } from "../../../../templates/props/tool/AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeGlove } from "../../../../templates/sport/equipment/AutoMovieArchetypeGlove";
import { AutoMovieArchetypeHighJump } from "../../../../templates/sport/equipment/AutoMovieArchetypeHighJump";
import { AutoMovieArchetypeSkateboard } from "../../../../templates/sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeStartingBlock } from "../../../../templates/sport/field/AutoMovieArchetypeStartingBlock";
import { AutoMovieArchetypeTarget } from "../../../../templates/sport/field/AutoMovieArchetypeTarget";
import { AutoMovieArchetypeCar } from "../../../../templates/vehicles/AutoMovieArchetypeCar";

import { expectProduct } from "./expectProduct";

test("HighJump preserves the original operation with omitted measurements", () => {
  const part = AutoMovieArchetypeHighJump.part({ kind: "highJump" });
  expectProduct(part, { sites: ["bar"] });
  assert.equal(part.draw?.fixed?.span, 4.04);
});

for (const [name, build, missing] of [
  ["Glove", () => AutoMovieArchetypeGlove.part({ kind: "catcher", hand: "right", webStraps: 3 }), ["width"]],
  ["Skateboard", () => AutoMovieArchetypeSkateboard.part({ model: "7.75x31.75" }), ["baseplate", "mass", "tread"]],
  ["StartingBlock", () => AutoMovieArchetypeStartingBlock.part({ frontFoot: "left" }), ["angle", "plateThickness", "setback", "spacing"]],
] as const)
  test(`${name} preserves the original operation with omitted measurements and reports required fields in order`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const { errors } = readPartProducts(compiler, build());
      assert.deepEqual(errors.map(({ kind, path, value }) => ({ kind, path, value })),
        missing.map((key) => ({ kind: "range", path: `$.root.part.draw.fixed.${key}`, value: null })));
      for (const error of errors) assert.match(error.reason, /Supply the required measurement/);
    } finally {
      compiler.close();
    }
  });

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

const SCALES: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.012, height: 0.02, depth: 0.1 },
    material: "wood",
    weight: { type: "measured", kg: 0.04 },
  },
  ports: { base: { frame: IDENTITY, accepts: "both" } },
  sites: { grip: { frame: IDENTITY, surface: { type: "point" } } },
};

/**
 * Exact failing specimens recorded by the development review, restored without suppression.
 * They stay red until the owning declaration or engine defect is repaired.
 */
for (const [name, build, check] of [
  ["CellFront default", () => AutoMovieArchetypeCellFront.part(), undefined],
  ["Car default", () => AutoMovieArchetypeCar.part(), undefined],
  ["FoldingKnife supplied scales", () => AutoMovieArchetypeFoldingKnife.part({ scales: SCALES }),
    (part: ReturnType<typeof AutoMovieArchetypeFoldingKnife.part>) => assert.equal(part.sites?.grip?.use, "handle")],
  ["Gurney thickness 0.18", () => AutoMovieArchetypeGurney.part({ thickness: 0.18 }), undefined],
  ["Target dartboard", () => AutoMovieArchetypeTarget.part({ kind: "dartboard" }), undefined],
] as const)
  test(`${name} compiles without unsupported join or symmetry findings`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      const part = build();
      const product = readPartProducts(compiler, part);
      assert.equal(
        product.errors.length,
        0,
        `${name}: ${product.errors.length} findings, first ${JSON.stringify(product.errors.slice(0, 4))}`,
      );
      check?.(part);
    } finally {
      compiler.close();
    }
  });

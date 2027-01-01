import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCellFront } from "../../../../templates/architecture/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeGurney } from "../../../../templates/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeFoldingKnife } from "../../../../templates/props/tool/AutoMovieArchetypeFoldingKnife";
import { AutoMovieArchetypeTarget } from "../../../../templates/sport/field/AutoMovieArchetypeTarget";
import { AutoMovieArchetypeCar } from "../../../../templates/vehicles/AutoMovieArchetypeCar";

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

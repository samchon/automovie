import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";
import { AutoMovieArchetypeBanknote } from "../../../../templates/props/AutoMovieArchetypeBanknote";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { loadPinnedExports, ORIGINAL_REVISION } from "./historical";

interface IOriginalNamespace {
  readonly create: (params: Readonly<Record<string, unknown>>, seed?: number) => IAutoMovieModelDeclaration;
}

test("loads the pinned original Ashtray declaration and compares valid and faulty public calls", { timeout: 45000 }, () => {
  const loaded = loadPinnedExports(ORIGINAL_REVISION, {
    ashtray: "models/props/household/AutoMovieArchetypeAshtray.ts",
    banknote: "models/props/equipment/AutoMovieArchetypeBanknote.ts",
  });
  const original = (loaded.ashtray as { readonly AutoMovieArchetypeAshtray: IOriginalNamespace })
    .AutoMovieArchetypeAshtray;
  const seed = 101;
  const compiler = new AutoMovieCompiler();
  try {
    const oldProducts = readPartProducts(compiler, original.create({ model: "nachtmann" }, seed));
    const current = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(AutoMovieArchetypeAshtray.part({ model: "nachtmann" }), { seed }),
    );
    assert.deepEqual(oldProducts.errors, []);
    assert.deepEqual(current.errors, []);
    assert.deepEqual(oldProducts.bounds?.size, current.bounds?.size);
    // Mass differs only by the binary64 summation order of the old floor+wall hulls and the
    // replacement's single turned vessel leaf.
    const mass = oldProducts.weight?.mass ?? Number.NaN;
    assert.ok(Number.isFinite(mass));
    assert.ok(Math.abs(mass - (current.weight?.mass ?? Number.NaN)) <= 64 * Number.EPSILON * Math.max(1, Math.abs(mass)));
    const comparison = comparePartProducts(oldProducts, current);
    // The pinned comparison exposes the intended representation differences instead of hiding them.
    assert.ok(comparison.solids.length > 0, "solid decomposition difference is reported");
    assert.ok(comparison.sites.length > 0, "site representation difference is reported");
    assert.ok(comparison.weight.length > 0, "inertia/centre follow the solid decomposition difference");

    const faultyOld = readPartProducts(compiler, original.create({ model: "nachtmann", diameter: -0.1 }, seed));
    const faultyCurrent = readPartProducts(compiler, AutoMovieArchetypeAshtray.part({ model: "nachtmann", diameter: -0.1 }));
    assert.ok(faultyOld.errors.length > 0, "the pinned original reports the faulty diameter");
    assert.ok(faultyCurrent.errors.length > 0, "the replacement reports the faulty diameter");

    const banknote = (loaded.banknote as Record<string, IOriginalNamespace>)["AutoMovieArchetypeBanknote"]!;
    const oldBanknote = readPartProducts(compiler, banknote.create({}));
    const currentBanknote = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(AutoMovieArchetypeBanknote.part(), { seed: 113 }),
    );
    assert.deepEqual(oldBanknote.errors, []);
    assert.deepEqual(currentBanknote.errors, []);
    assert.deepEqual(oldBanknote.bounds?.size, currentBanknote.bounds?.size);
    assert.equal(oldBanknote.weight?.mass, currentBanknote.weight?.mass);
    const banknoteDiff = comparePartProducts(oldBanknote, currentBanknote);
    assert.ok(banknoteDiff.solids.length > 0, "banknote solid identity difference is reported");
    assert.ok(banknoteDiff.sites.length > 0, "banknote site representation difference is reported");
    assert.ok(banknoteDiff.masses.length > 0, "banknote per-part mass projection difference is reported");
    assert.ok(banknoteDiff.looks.length > 0, "banknote material projection difference is reported");
  } finally {
    compiler.close();
  }
});

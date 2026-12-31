import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { comparePartProducts } from "../../../../internal/test/part-changes/comparePartProducts";
import { nameInput } from "../../../../internal/test/part-changes/nameInput";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDoor } from "../../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFloorHazardPatch } from "../../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeAshtray } from "../../../../templates/props/AutoMovieArchetypeAshtray";

type Size = IAutoMovieModelDeclaration.IBind<number, string>;

for (const [name, unit, value, make] of [
  ["ashtray diameter", "m", 0.1, (diameter: Size) => AutoMovieArchetypeAshtray.part({ diameter })],
  ["door width", "m", 0.9, (width: Size) => AutoMovieArchetypeDoor.part({ width })],
  ["wet floor sign width", "m", 0.3, (width: Size) =>
    AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign", width })],
] as const)
  test(`gives a number and a named dimension one product for the ${name}`, () => {
    const compiler = new AutoMovieCompiler({ brands: types });
    try {
      const literal = readPartProducts(compiler, make(value));
      const named = readPartProducts(compiler, nameInput(make, unit, value));
      assert.deepEqual(literal.errors, []);
      assert.deepEqual(named.errors, []);
      const { dimensions: _draw, ...products } = comparePartProducts(literal, named);
      for (const [field, changes] of Object.entries(products))
        assert.deepEqual(changes, [], `${name}: ${field}`);
    } finally {
      compiler.close();
    }
  });

test("increasing the ashtray diameter changes its bounds and mass independently", () => {
  const compiler = new AutoMovieCompiler({ brands: types });
  try {
    const base = readPartProducts(compiler, AutoMovieArchetypeAshtray.part({ diameter: 0.1 }));
    const larger = readPartProducts(compiler, AutoMovieArchetypeAshtray.part({ diameter: 0.12 }));
    assert.deepEqual([base.errors, larger.errors], [[], []]);
    assert.ok(Math.abs((base.bounds?.size.x ?? 0) - 0.1) < 1e-9);
    assert.ok(Math.abs((larger.bounds?.size.x ?? 0) - 0.12) < 1e-9);
    assert.notEqual(larger.weight?.mass, base.weight?.mass);
    assert.ok((larger.weight?.mass ?? 0) > (base.weight?.mass ?? 0));
    assert.deepEqual(larger.controls, base.controls);
  } finally {
    compiler.close();
  }
});

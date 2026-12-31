import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ACCESSORY_INPUTS } from "../../executable/cases/internal/ACCESSORY_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCigarette } from "../../templates/props/AutoMovieArchetypeCigarette";
import { readPartProducts } from "../test/part-changes/readPartProducts";

test("reports a cigarette whose filter equals or exceeds its length", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const { mass: kg, ...cigarette } = ACCESSORY_INPUTS.smoking.cigarette;
    const product = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(
        AutoMovieArchetypeCigarette.part({
          ...cigarette,
          kg,
          filter: cigarette.length,
        }),
      ),
    );
    assert.ok(product.errors.some(({ path }) => path.endsWith("filter")), JSON.stringify(product.errors));
  } finally {
    compiler.close();
  }
});

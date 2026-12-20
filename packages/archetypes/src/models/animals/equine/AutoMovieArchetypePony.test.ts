import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("keeps the pony's paired measurements across seeded compilations", () => {
  const { pony } = EQUID_INPUTS;
  for (const seed of [1, 2, 3, 4, 5]) {
    const { model } = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypePony.create(pony, seed),
    ));
    assert.equal(model.archetype, AutoMovieArchetypePony.ARCHETYPE);
    assert.ok(Math.abs(model.dimensions.withersHeight! - 1.2954) <= 1e-9);
    assert.ok(Math.abs(model.dimensions.girth! - 1.6256) <= 1e-9);
    assert.ok(Math.abs(model.properties!.mass - pony.mass) <= 1e-9);
  }
});

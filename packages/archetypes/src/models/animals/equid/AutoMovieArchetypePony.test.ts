import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("keeps the pony's paired measurements: 51 in high, 64 in round and 722 lb", () => {
  const { model } = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypePony.create(EQUID_INPUTS.pony, 1),
  ));
  assert.equal(model.archetype, AutoMovieArchetypePony.ARCHETYPE);
  assert.ok(Math.abs(model.dimensions.withersHeight! - 1.2954) <= 1e-9);
  assert.ok(Math.abs(model.dimensions.girth! - 1.6256) <= 1e-9);
  assert.ok(Math.abs(model.properties!.mass - 722 * 0.45359237) <= 1e-9);
});

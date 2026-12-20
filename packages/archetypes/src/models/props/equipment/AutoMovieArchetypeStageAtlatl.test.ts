import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";

describe("AutoMovieArchetypeStageAtlatl", (): void => {
  test("builds each drawn atlatl at its stated length and weight under its scene id", (): void => {
    const { kind: _kind, ...inputs } = LONG_TOOL_INPUTS.atlatl;
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeStageAtlatl.create(
            { ...inputs, id: "camp/atlatl" },
            seed,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const { length, mass } = publication.model.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      assert.ok(
        Math.abs(archetypeExtent(reader, "y").size - length) <= 1e-12,
        `${seed} length`,
      );
      assert.ok(
        Math.abs(publication.model.properties!.mass - mass) <= 1e-12,
        `${seed} mass`,
      );
      assert.equal(publication.model.id, "camp/atlatl");
    }
  });
});

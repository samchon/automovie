import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageSling } from "./AutoMovieArchetypeStageSling";

describe("AutoMovieArchetypeStageSling", (): void => {
  test("builds each drawn sling at its stated weight under its scene id", (): void => {
    const { kind: _kind, ...inputs } = LONG_TOOL_INPUTS.sling;
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeStageSling.create(
            { ...inputs, id: "camp/sling" },
            seed,
          ),
        ),
      );
      const mass: number | undefined = publication.model.dimensions.mass;
      assert.ok(
        mass !== undefined &&
          Math.abs(publication.model.properties!.mass - mass) <= 1e-12,
        `${seed} mass`,
      );
      assert.equal(publication.model.id, "camp/sling");
    }
  });
});

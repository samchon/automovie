import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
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

  test("meets its two cords where each has run half of what the pouch leaves of the length", (): void => {
    const { kind: _kind, ...inputs } = LONG_TOOL_INPUTS.sling;
    for (const own of [{}, { length: 1.2, pouchLength: 0.3 }]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeStageSling.create({ ...inputs, ...own }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const { length, pouchLength } = publication.model.dimensions;
      assert.ok(length !== undefined && pouchLength !== undefined);
      const loop = archetypeExtent(reader, "y", ["loop"]);
      const height: number = (loop.low + loop.high) / 2;
      assert.ok(
        Math.abs(
          2 * Math.hypot(pouchLength / 2, height) + pouchLength - length,
        ) <= 1e-9,
        `${length} laid out`,
      );
    }
  });
});

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

describe("a barbell", (): void => {
  test("keeps its mass and its shaft between the collars at every grip", (): void => {
    for (const grip of [0.6, 1.07, 1.2]) {
      const publication = requireArchetypeFixture(compiler.model.compile(
        AutoMovieArchetypeBarbell.create({
          location: { file: "src/executable/cases/barbellModels.test.ts", line: 14, column: 9 },
          ...GYM_INPUTS.barbell, kind: "mens", grip, load: 20, disc: 0.45, stack: 0.08,
        }, 1),
      ));
      const barbell = publication.model;
      assert.ok(Math.abs(barbell.properties!.mass - 60) < 1e-9, `mass at ${grip}`);
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
      const { low, high } = archetypeExtent(reader, "x",
        barbell.parts.map(({ id }) => id).filter((id) => id.startsWith("shaft")),
      );
      // The rules set 1.31 m between the inner collars.
      const half: number = 1.31 / 2;
      assert.ok(Math.abs(low + half) < 1e-9, `right end ${low} at ${grip}`);
      assert.ok(Math.abs(high - half) < 1e-9, `left end ${high} at ${grip}`);
      for (const [id, x] of [
        ["gripLeft", grip / 2],
        ["gripRight", -grip / 2],
      ] as const)
        assert.ok(
          Math.abs(barbell.affordances.find((site) => site.id === id)!.frame.translation.x - x) < 1e-9,
          `${id} at ${grip}`,
        );
    }
  });
});

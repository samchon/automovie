import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBarbell } from "../../templates/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeSleeve } from "../../templates/gym/AutoMovieArchetypeSleeve";
import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { asPartCase } from "./internal/asPartCase";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";

describe("a barbell", (): void => {
  test("keeps its mass and its shaft between the collars at every grip", (): void => {
    for (const grip of [0.6, 1.07, 1.2]) {
      const plate = {
        key: "plate",
        part: AutoMovieArchetypeSleeve.plate({
          outerDiameter: 0.45,
          boreDiameter: 0.0504,
          thickness: 0.08,
          kg: 20,
        }),
      };
      const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
        asPartCase("case", AutoMovieArchetypeBarbell.part({
          kind: "mens",
          grip,
          hand: GYM_INPUTS.barbell.hand,
          leftPlates: [plate],
          rightPlates: [plate],
        }), { seed: 1 }),
      ));
      const barbell = publication.model;
      assert.ok(Math.abs(barbell.properties!.mass - 60) < 1e-9, `mass at ${grip}`);
      const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
      const { low, high } = archetypeExtent(reader, "x",
        barbell.parts.map(({ id }) => id).filter((id) => id.startsWith("shaft")),
      );
      // The rules set 1.31 m between the inner collars.
      const half: number = 1.31 / 2;
      assert.ok(Math.abs(low + half) < 1e-9, `right end ${low} at ${grip}`);
      assert.ok(Math.abs(high - half) < 1e-9, `left end ${high} at ${grip}`);
      for (const [id, x] of [
        ["leftGrip", grip / 2],
        ["rightGrip", -grip / 2],
      ] as const)
        assert.ok(
          Math.abs(barbell.affordances.find((site) => site.id === id)!.frame.translation.x - x) < 1e-9,
          `${id} at ${grip}`,
        );
    }
  });
});

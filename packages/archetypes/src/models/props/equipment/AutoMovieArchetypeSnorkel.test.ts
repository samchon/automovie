import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeSnorkel } from "./AutoMovieArchetypeSnorkel";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeSnorkel.test.ts",
  line: 10,
  column: 1,
} as const;

describe("AutoMovieArchetypeSnorkel", (): void => {
  test("runs the barrel up from the mouthpiece's level to the top opening that caps it", (): void => {
    for (const [length, mass] of [
      [0.32, 0.12],
      [0.36, 0.15],
      [0.4, 0.18],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSnorkel.create({
            location: LOCATION,
            length,
            mass,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const barrel = archetypeExtent(reader, "y", ["barrel"]);
      const topAffordance = publication.model.affordances.find(
        ({ id }) => id === "top",
      );
      assert.ok(topAffordance !== undefined);
      const top = topAffordance.frame.translation;
      assert.ok(
        Math.abs(barrel.low) <= 1e-12 && Math.abs(barrel.high - top.y) <= 1e-12,
        `${length} up to the opening`,
      );
      const x = archetypeExtent(reader, "x", ["barrel"]);
      const z = archetypeExtent(reader, "z", ["barrel"]);
      assert.ok(
        Math.abs((x.low + x.high) / 2 - top.x) <= 1e-12 &&
          Math.abs((z.low + z.high) / 2 - top.z) <= 1e-12,
        `${length} the opening caps the barrel`,
      );
    }
  });

  test("is worn at the mouthpiece's open end, the model's origin, the mouthpiece reaching the barrel's foot", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeSnorkel.create({
          location: LOCATION,
          ...ACCESSORY_INPUTS.snorkel,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const wearAffordance = publication.model.affordances.find(
      ({ id }) => id === "wear",
    );
    assert.ok(wearAffordance !== undefined);
    const wear = wearAffordance.frame.translation;
    assert.deepEqual([wear.x, wear.y, wear.z], [0, 0, 0]);
    const mouth = archetypeExtent(reader, "x", ["mouthpiece"]);
    const barrel = archetypeExtent(reader, "x", ["barrel"]);
    // A straight mouthpiece from the origin to the barrel's foot is centred half way to the barrel's axis.
    assert.ok(
      Math.abs((mouth.low + mouth.high) / 2 - (barrel.low + barrel.high) / 4) <=
        1e-9,
      "the mouthpiece reaches the barrel's foot",
    );
  });

  test("names both missing measures in one fault", (): void => {
    const unmeasured = { location: LOCATION } as AutoMovieArchetypeSnorkel.IParams;
    const result = compiler.model.compile(
      AutoMovieArchetypeSnorkel.create(unmeasured),
    );
    const faults = requireDrawnFaults(result);
    for (const name of ["length", "mass"])
      assert.ok(
        faults.some(({ segments }) => segments.includes(name)),
        `${name}: ${JSON.stringify(faults)}`,
      );
  });
});

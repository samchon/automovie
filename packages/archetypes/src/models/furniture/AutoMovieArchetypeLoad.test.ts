import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";

/** HSE INDG143: 25 kg, the whole load a crate's contents fill up to. */
const HSE: number = 25;

describe("AutoMovieArchetypeLoad", (): void => {
  test("admits a crate's contents from none up to the HSE 25 kg whole, both ends included", (): void => {
    for (const load of [0, HSE - 2.5]) {
      const crate = requireArchetypeFixture(AutoMovieArchetypeLoad.create({ kind: "crate", mass: 2.5, load }));
      assert.ok(Math.abs(crate.body.mass - (2.5 + load)) <= 1e-12, `${load} kg`);
    }
  });

  test("refuses contents below none or past the HSE 25 kg whole, naming the room left", (): void => {
    for (const load of [-1, HSE - 2.5 + 0.1])
      assertArchetypeRefused(
        AutoMovieArchetypeLoad.create({ kind: "crate", mass: 2.5, load }),
        { kind: "parameter", archetype: "load", axis: "load", value: load, feasible: { kind: "range", minimum: 0, maximum: HSE - 2.5, unit: "kg" } },
        `crate ${load} kg`,
      );
  });

  test("takes no contents in a filled sack, whose own mass is its whole", (): void => {
    assertArchetypeRefused(
      AutoMovieArchetypeLoad.create({ kind: "sack", load: 0.1 }),
      { kind: "parameter", archetype: "load", axis: "load", value: 0.1, feasible: { kind: "range", minimum: 0, maximum: 0, unit: "kg" } },
      "sack",
    );
  });
});

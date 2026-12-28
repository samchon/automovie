import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

const side = EQUID_INPUTS.equipment.sidesaddle;

// The girth, not the seed, sets how wide the barrel is that the leathers hang on.
for (const [barrel, wearer] of [
  ["narrow", EQUID_INPUTS.pony],
  ["wide", EQUID_INPUTS.horse],
] as const)
  test(`hangs the side-saddle seat and stirrup on the near side of an equid with a ${barrel} barrel`, () => {
    const fixture = openPartFixture({
      equid: AutoMovieArchetypeHorse.part({
        body: wearer.body,
        withersHeight: wearer.withersHeight,
        girth: wearer.girth,
        massKg: wearer.mass,
        tack: side,
      }),
    });
    try {
      assert.ok(fixture.port("equid", "seat").at[0] > 0, "seat on near side");
      assert.ok(fixture.port("equid", "leftStirrup").at[0] > 0, "near-side stirrup");
      assert.ok(fixture.port("equid", "fixedHead").at[0] > 0, "fixed head on near side");
      assert.ok(!fixture.sites("equid").includes("rightStirrup"), "no off-side stirrup");
    } finally {
      fixture.close();
    }
  });

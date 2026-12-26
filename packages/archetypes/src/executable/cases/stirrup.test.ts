import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

test("a stirrup's tread follows its leather's drop one for one", (): void => {
  const { saddle } = EQUID_INPUTS.equipment;
  const tread = (stirrupDrop: number): number => {
    const { model } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeHorse.create({
      ...EQUID_INPUTS.horse, tack: { ...saddle, saddle: { ...saddle.saddle, stirrupDrop } },
    }, 1)));
    const site = model.affordances.find(({ id }) => id === "leftStirrup");
    assert.ok(site);
    return site.frame.translation.y;
  };
  assert.ok(Math.abs(tread(0.55) - tread(0.75) - 0.2) <= 1e-9);
});

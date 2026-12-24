import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCarryBasket } from "../container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";

test("reports missing or impossible tray and basket measurements", (): void => {
  const basket = { model: "risatorp25", mass: 0.55, wall: 0.012 } as const;
  const cases: Readonly<Record<string, IAutoMovieModelDeclaration>> = {
    "tray without mass": AutoMovieArchetypeServingTray.create(
      { model: "smorling", wall: 0.012 },
      1,
    ),
    "tray wall equal to height": AutoMovieArchetypeServingTray.create(
      { model: "smorling", mass: 0.7, wall: 0.03 },
      1,
    ),
    "basket without grip and clearance": AutoMovieArchetypeCarryBasket.create(
      basket,
      1,
    ),
    "basket grip wider than depth": AutoMovieArchetypeCarryBasket.create(
      { ...basket, grip: 0.3, clearance: 0.12 },
      1,
    ),
    "basket carrying bar intersecting rim": AutoMovieArchetypeCarryBasket.create(
      { ...basket, grip: 0.04, clearance: 0.01 },
      1,
    ),
  };
  for (const [name, declaration] of Object.entries(cases))
    assert.ok(!compiler.model.compile(declaration).success, name);
});

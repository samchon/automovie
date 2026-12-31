import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../../executable/cases/internal/archetypeFamilyCompiler";
import { listArchetypeFaults } from "../../../../executable/cases/internal/listArchetypeFaults";
import { AutoMovieArchetypeCarryBasket } from "../container/AutoMovieArchetypeCarryBasket";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";

const basket = { model: "risatorp25", mass: 0.55, wall: 0.012 } as const;
const tray = { model: "smorling", wall: 0.012 } as const;

function faults(declaration: IAutoMovieModelDeclaration) {
  const result = archetypeFamilyCompiler.model.compile(declaration);
  assert.ok(!result.success, declaration.name ?? declaration.id);
  return listArchetypeFaults(result);
}

test("reports missing tray mass", () => {
  const errors = faults(AutoMovieArchetypeServingTray.create(tray, 1));
  assert.ok(errors.some(({ reason }) => reason.includes("Measured tray or basket mass in kilograms.")));
});

test("reports all four zero-height tray walls when the floor fills the tray", () => {
  const errors = faults(AutoMovieArchetypeServingTray.create({ ...tray, mass: 0.7, wall: 0.03 }, 1));
  assert.deepEqual(
    errors.filter(({ reason }) => reason === "Expected a positive height.").map(({ segments }) => segments),
    [1, 2, 3, 4].map((index) => ["parts", index, "shape", "height"]),
  );
});

test("reports missing basket grip and clearance separately", () => {
  const errors = faults(AutoMovieArchetypeCarryBasket.create(basket, 1));
  for (const text of ["Measured carrying handle bar diameter.", "Measured carrying bar height above rim."])
    assert.ok(errors.some(({ reason }) => reason.includes(text)), JSON.stringify(errors));
});

test.each([[0.3, 0.12], [0.04, 0.01]])("reports a basket bar of diameter %s entering the rim at clearance %s", (grip, clearance) => {
  const errors = faults(AutoMovieArchetypeCarryBasket.create({ ...basket, grip, clearance }, 1));
  assert.ok(errors.some(({ reason }) => /handle enters .* into .*wall/i.test(reason)), JSON.stringify(errors));
});

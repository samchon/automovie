import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

test("opens a laptop by its hinge as far as its author states", (): void => {
  const { model } = prepareStationery(AutoMovieArchetypeLaptop.create({ ...KEYBOARD_INPUTS.laptop }, 1));
  assert.equal(stationerySite(model, "hinge").travel, KEYBOARD_INPUTS.laptop.opening);
  assert.ok(model.affordances.some(({ rides }) => rides === "hinge"));
});

test("reports a conflicting case width on each hardware row", (): void => {
  for (const declaration of [
    AutoMovieArchetypeDesktopKeyboard.create({ ...KEYBOARD_INPUTS.keyboard, model: "numericKeypad" }),
    AutoMovieArchetypeDesktopKeyboard.create({ ...KEYBOARD_INPUTS.keyboard, model: "touchId" }),
    AutoMovieArchetypeLaptop.create({ ...KEYBOARD_INPUTS.laptop, model: "air13" }),
    AutoMovieArchetypeLaptop.create({ ...KEYBOARD_INPUTS.laptop, model: "air15" }),
  ]) {
    const built = archetypeFamilyCompiler.model.compile({
      ...declaration,
      draw: { ...declaration.draw, fixed: { ...declaration.draw.fixed, width: 1 } },
    });
    assert.ok(requireDrawnFaults(built).some(({ segments }) => segments.includes("width")));
  }
});

import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeKeyboard } from "./AutoMovieArchetypeKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

/** Each kind of a saved recipe. */
const SAVED: Readonly<
  Record<AutoMovieArchetypeKeyboard.Kind, (seed: number) => IAutoMovieModelDeclaration>
> = {
  keyboard: (seed) => AutoMovieArchetypeKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 17, column: 23 }, ...KEYBOARD_INPUTS.keyboard, kind: "keyboard" }, seed),
  laptop: (seed) => AutoMovieArchetypeKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 18, column: 21 }, ...KEYBOARD_INPUTS.laptop, kind: "laptop" }, seed),
};

/** The producer the table names for each kind. */
const OWN: typeof SAVED = {
  keyboard: (seed) => AutoMovieArchetypeKeyboard.PRODUCERS.keyboard({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 23, column: 23 }, ...KEYBOARD_INPUTS.keyboard }, seed),
  laptop: (seed) => AutoMovieArchetypeKeyboard.PRODUCERS.laptop({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 24, column: 21 }, ...KEYBOARD_INPUTS.laptop }, seed),
};

test("builds each kind as its named producer builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeKeyboard.KINDS,
      (kind, seed) => SAVED[kind](seed),
      OWN,
    ),
    [],
  );
});

test("closes a saved laptop by the hinge of its own family", (): void => {
  const chosen = prepareStationery(SAVED.laptop(1)).model;
  const own = prepareStationery(OWN.laptop(1)).model;
  assert.equal(stationerySite(chosen, "hinge").travel, KEYBOARD_INPUTS.laptop.opening);
  assert.ok(chosen.affordances.some(({ rides }) => rides === "hinge"));
  assert.deepEqual(chosen.affordances, own.affordances);
  assert.deepEqual(chosen.masses, own.masses);
});

test("reports a conflicting case width on each hardware row", () => {
  for (const declaration of [
    AutoMovieArchetypeDesktopKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 52, column: 5 }, ...KEYBOARD_INPUTS.keyboard, model: "numericKeypad" }),
    AutoMovieArchetypeDesktopKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 53, column: 5 }, ...KEYBOARD_INPUTS.keyboard, model: "touchId" }),
    AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 54, column: 5 }, ...KEYBOARD_INPUTS.laptop, model: "air13" }),
    AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 55, column: 5 }, ...KEYBOARD_INPUTS.laptop, model: "air15" }),
  ]) {
    const built = compiler.model.compile({
      ...declaration,
      draw: { ...declaration.draw, fixed: { ...declaration.draw.fixed, width: 1 } },
    });
    assert.ok(requireDrawnFaults(built).some(({ segments }) => segments.includes("width")));
  }
});

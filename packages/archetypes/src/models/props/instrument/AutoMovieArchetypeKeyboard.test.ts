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

/** The family that builds the desktop keyboard on its own. */
const OWN: Readonly<
  Record<"keyboard", (seed: number) => IAutoMovieModelDeclaration>
> = {
  keyboard: (seed) => AutoMovieArchetypeDesktopKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 17, column: 23 }, ...KEYBOARD_INPUTS.keyboard }, seed),
};

test("builds the desktop keyboard as its own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      ["keyboard"] as const,
      (kind, seed) => AutoMovieArchetypeKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 24, column: 23 }, ...KEYBOARD_INPUTS.keyboard, kind }, seed),
      OWN,
    ),
    [],
  );
});

test("builds the laptop's own open body and contacts, standing without the hinge that closes it", (): void => {
  for (const seed of [1, 7]) {
    const chosen = prepareStationery(AutoMovieArchetypeKeyboard.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 33, column: 38 }, ...KEYBOARD_INPUTS.laptop, kind: "laptop" }, seed)).model;
    const own = prepareStationery(AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeKeyboard.test.ts", line: 34, column: 35 }, ...KEYBOARD_INPUTS.laptop }, seed)).model;
    assert.ok(!chosen.affordances.some(({ id }) => id === "hinge"));
    assert.deepEqual(chosen.parts, own.parts);
    assert.deepEqual(chosen.masses, own.masses);
    assert.deepEqual(chosen.properties, own.properties);
    assert.equal(stationerySite(own, "hinge").travel, KEYBOARD_INPUTS.laptop.opening);
    assert.ok(own.affordances.some(({ rides }) => rides === "hinge"));
    assert.deepEqual(
      chosen.affordances,
      own.affordances
        .filter(({ id }) => id !== "hinge")
        .map(({ rides: _, ...still }) => still),
    );
  }
});

test("refuses a conflicting case width on each hardware row", () => {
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
    assert.ok(!built.success && built.errors.some(({ segments }) => segments.includes("width")));
  }
});

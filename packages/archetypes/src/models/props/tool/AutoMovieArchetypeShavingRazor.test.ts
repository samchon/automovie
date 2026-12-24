import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeShavingRazor } from "./AutoMovieArchetypeShavingRazor";

/** Each read razor's length and weight: Edwin Jagger's 129 mm and 87 g, Gillette Mach3's 5.4 in and 35 g. */
const RAZORS = [
  ["edwinJagger", 0.129, 0.087],
  ["gilletteMach3", 5.4 * AutoMovieArchetypeUnits.INCH, 0.035],
] satisfies [NonNullable<AutoMovieArchetypeShavingRazor.IParams["model"]>, number, number][];

describe("AutoMovieArchetypeShavingRazor", (): void => {
  test("builds each read razor whole, ending in a head wider than it is long", (): void => {
    for (const [model, length, mass] of RAZORS) {
      const razor = prepareStationery(AutoMovieArchetypeShavingRazor.create({ location: { file: "src/models/props/tool/AutoMovieArchetypeShavingRazor.test.ts", line: 19, column: 39 }, ...CARE_INPUTS.razor, model }, 1));
      assert.ok(Math.abs(archetypeExtent(razor.reader, "z").size - length) <= 1e-12, `${model} length`);
      // The weight is the sum of the parts' shares, rounded at each of them.
      assert.ok(Math.abs(razor.model.properties!.mass - mass) <= 1e-12, `${model} mass`);
      assert.ok(archetypeExtent(razor.reader, "x", ["head"]).size > archetypeExtent(razor.reader, "z", ["head"]).size, `${model} the head lies across the handle`);
      assert.ok(Math.abs(archetypeExtent(razor.reader, "z", ["head"]).high - archetypeExtent(razor.reader, "z").high) <= 1e-12, `${model} the head at the end`);
    }
  });
});

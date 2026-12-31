import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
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
      const razor = prepareStationery(AutoMovieArchetypeShavingRazor.create({ ...CARE_INPUTS.razor, model }, 1));
      assert.ok(Math.abs(archetypeExtent(razor.reader, "z").size - length) <= 1e-12, `${model} length`);
      // The weight is the sum of the parts' shares, rounded at each of them.
      assert.ok(Math.abs(razor.model.properties!.mass - mass) <= 1e-12, `${model} mass`);
      assert.ok(archetypeExtent(razor.reader, "x", ["head"]).size > archetypeExtent(razor.reader, "z", ["head"]).size, `${model} the head lies across the handle`);
      assert.ok(Math.abs(archetypeExtent(razor.reader, "z", ["head"]).high - archetypeExtent(razor.reader, "z").high) <= 1e-12, `${model} the head at the end`);
    }
  });

  test("sets bladeRise from the stated measurement", (): void => {
    const stock = prepareStationery(
      AutoMovieArchetypeShavingRazor.create({ ...CARE_INPUTS.razor, model: "gilletteMach3" }, 1),
    ).model;
    const raised = prepareStationery(
      AutoMovieArchetypeShavingRazor.create(
        { ...CARE_INPUTS.razor, model: "gilletteMach3", bladeRise: 0.0005 },
        1,
      ),
    ).model;
    assert.equal(stock.dimensions.bladeRise, 0.0003);
    assert.equal(raised.dimensions.bladeRise, 0.0005);
  });
});

test("the pivot carries the stated blades and the face follows their cutting edges", () => {
  const razor = prepareArchetype(AutoMovieArchetypeShavingRazor.create({
    ...CARE_INPUTS.razor, model: "gilletteMach3", blades: 4, pivot: 30,
  }, 1));
  assert.deepEqual(razor.affordance("pivot").parts!.slice().sort(), [
    "blade-0", "blade-1", "blade-2", "blade-3", "head",
  ]);
  for (const angle of [0, 15, 30, 0]) {
    const state = { pivot: [angle] };
    const heights = ["blade-0", "blade-3"].map((id) =>
      archetypeExtent(razor.reader, "y", [id], state).high);
    assert.equal(Math.abs(heights[0]! - heights[1]!) > 1e-9, angle > 0);
    if (!angle) assert.ok(Math.abs(razor.site("face", state).y - heights[0]!) < 1e-9);
  }
});

test("ShavingRazor reports the original blades count before expanding its members", () => {
  for (const blades of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeShavingRazor.create({ ...CARE_INPUTS.razor, model: "gilletteMach3", blades }, 1),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "blades" && value === blades), JSON.stringify(result.errors));
  }
});

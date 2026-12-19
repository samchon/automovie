import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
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
      const razor = requireArchetypeFixture(AutoMovieArchetypeShavingRazor.create({ model }, 1));
      assert.ok(Math.abs(archetypeExtent(razor, "z").size - length) <= 1e-12, `${model} length`);
      assert.equal(razor.body?.mass, mass);
      assert.ok(archetypeExtent(razor, "x", ["head"]).size > archetypeExtent(razor, "z", ["head"]).size, `${model} the head lies across the handle`);
      assert.ok(Math.abs(archetypeExtent(razor, "z", ["head"]).high - archetypeExtent(razor, "z").high) <= 1e-12, `${model} the head at the end`);
    }
  });
});

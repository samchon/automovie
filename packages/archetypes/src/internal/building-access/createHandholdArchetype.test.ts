import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createHandholdArchetype } from "./createHandholdArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;
const INCH: number = AutoMovieArchetypeUnits.INCH;

test("stands the pole and the overhead rail at the Duluth specification's 70 in", (): void => {
  const pole = requireArchetypeFixture(createHandholdArchetype({ kind: "pole" }, 3));
  near(archetypeExtent(pole, "y").high, 70 * INCH);
  near(pole.affordance("pole").length ?? NaN, 70 * INCH);
  near(requireArchetypeFixture(createHandholdArchetype({ kind: "strap" }, 3)).affordance("rail").frame.translation.y, 70 * INCH);
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}

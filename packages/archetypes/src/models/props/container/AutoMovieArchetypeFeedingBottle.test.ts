import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeFeedingBottle } from "./AutoMovieArchetypeFeedingBottle";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

test("tops the barrel with the teat, holds the barrel's whole length round its middle and feeds from the teat's tip", (): void => {
  for (const seed of [1, 2, 3]) {
    const bottle = requireArchetypeFixture(AutoMovieArchetypeFeedingBottle.create({}, seed));
    const barrel = archetypeExtent(bottle, "y", ["barrel"]);
    const teat = archetypeExtent(bottle, "y", ["teat"]);
    near(barrel.low, 0, `${seed} barrel on the table`);
    near(teat.low, barrel.high, `${seed} teat on the barrel`);
    const grip = bottle.affordance("grip");
    near(grip.frame.translation.y, (barrel.low + barrel.high) / 2, `${seed} grip at the barrel's middle`);
    near(grip.length!, barrel.size, `${seed} grip along the barrel`);
    near(grip.aperture!, archetypeExtent(bottle, "x", ["barrel"]).size, `${seed} grip round the barrel`);
    near(bottle.affordance("teat").frame.translation.y, teat.high, `${seed} feeds from the tip`);
  }
});

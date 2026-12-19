import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeScissors } from "./AutoMovieArchetypeScissors";

describe("AutoMovieArchetypeScissors", (): void => {
  test("spans its stated length from the rings to the blades' tips, pivoting at the origin and cutting at mid-blade", (): void => {
    const scissors = requireArchetypeFixture(AutoMovieArchetypeScissors.create());
    const { length, blade } = scissors.dimensions;
    assert.ok(length !== undefined && blade !== undefined);
    const z = archetypeExtent(scissors, "z");
    assert.ok(Math.abs(z.size - length) <= 1e-12, "the stated length overall");
    assert.ok(Math.abs(archetypeExtent(scissors, "z", ["blade-lower"]).high - blade) <= 1e-12, "the blade's tip the stated blade beyond the pivot");
    assert.equal(scissors.affordance("pivot").frame.translation.z, 0);
    assert.ok(Math.abs(scissors.affordance("tip").frame.translation.z - z.high) <= 1e-12, "the tip");
    assert.ok(Math.abs(scissors.affordance("cut").frame.translation.z - z.high / 2) <= 1e-12, "the cut at mid-blade");
  });

  test("puts a finger and a thumb through the rings, the thumb's riding the pivot", (): void => {
    const scissors = requireArchetypeFixture(AutoMovieArchetypeScissors.create({ id: "shears" }));
    assert.equal(scissors.id, "shears");
    for (const [id, ring] of [
      ["fingerRing", "ring-finger"],
      ["thumbRing", "ring-thumb"],
    ] satisfies ["fingerRing" | "thumbRing", string][]) {
      const hold = scissors.affordance(id);
      const x = archetypeExtent(scissors, "x", [ring]);
      const z = archetypeExtent(scissors, "z", [ring]);
      assert.ok(Math.abs(hold.frame.translation.x - (x.low + x.high) / 2) <= 1e-12, `${id} x`);
      assert.ok(Math.abs(hold.frame.translation.z - (z.low + z.high) / 2) <= 1e-12, `${id} z`);
      assert.ok(hold.aperture !== undefined && Math.abs(hold.aperture - x.size) <= 1e-12, `${id} across the ring`);
    }
    assert.equal(scissors.affordance("thumbRing").rides, "pivot");
    assert.equal(scissors.affordance("fingerRing").rides, undefined);
  });
});

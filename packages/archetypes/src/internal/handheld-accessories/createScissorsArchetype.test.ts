import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createScissorsArchetype } from "./createScissorsArchetype";

describe("createScissorsArchetype", (): void => {
  test("spans 8 inches from the rings to the 100 mm blades' tips, pivoting at the origin", (): void => {
    const scissors = createScissorsArchetype();
    const z = archetypeExtent(scissors, "z");
    assert.ok(Math.abs(z.size - 8 * 0.0254) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(scissors, "z", ["blade-lower"]).high - 0.1) <= 1e-12);
    assert.equal(scissors.affordance("pivot").frame.translation.z, 0);
    assert.ok(Math.abs(scissors.affordance("tip").frame.translation.z - z.high) <= 1e-12);
    assert.ok(Math.abs(scissors.affordance("cut").frame.translation.z - z.high / 2) <= 1e-12);
  });

  test("puts a finger and a thumb in the 22 mm rings, the thumb's riding the pivot", (): void => {
    const scissors = createScissorsArchetype({ id: "shears" });
    for (const [id, ring] of [
      ["fingerRing", "ring-finger"],
      ["thumbRing", "ring-thumb"],
    ] satisfies ["fingerRing" | "thumbRing", string][]) {
      const hold = scissors.affordance(id);
      const x = archetypeExtent(scissors, "x", [ring]);
      const z = archetypeExtent(scissors, "z", [ring]);
      assert.ok(Math.abs(hold.frame.translation.x - (x.low + x.high) / 2) <= 1e-12);
      assert.ok(Math.abs(hold.frame.translation.z - (z.low + z.high) / 2) <= 1e-12);
      assert.equal(hold.aperture, 0.022);
    }
    assert.equal(scissors.affordance("thumbRing").rides, "pivot");
    assert.equal(scissors.affordance("fingerRing").rides, undefined);
  });
});

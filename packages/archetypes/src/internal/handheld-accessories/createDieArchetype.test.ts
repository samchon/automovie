import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDieArchetype } from "./createDieArchetype";

describe("createDieArchetype", (): void => {
  test("rests a 16 mm cube on Y zero, centred in X and Z, with its top socket on its upper face", (): void => {
    const die = createDieArchetype();
    for (const [axis, low] of [
      ["x", -0.008],
      ["y", 0],
      ["z", -0.008],
    ] satisfies ["x" | "y" | "z", number][]) {
      const extent = archetypeExtent(die, axis);
      assert.ok(Math.abs(extent.low - low) <= 1e-12 && Math.abs(extent.size - 0.016) <= 1e-12, axis);
    }
    assert.ok(Math.abs(die.affordance("top").frame.translation.y - 0.016) <= 1e-12);
    assert.equal(die.affordance("grip").aperture, 0.016);
  });
});

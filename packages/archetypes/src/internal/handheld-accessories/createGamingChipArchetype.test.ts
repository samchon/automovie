import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createGamingChipArchetype } from "./createGamingChipArchetype";

describe("createGamingChipArchetype", (): void => {
  test("lays a 39 mm chip 3.3 mm thick on Y zero, pinched across its diameter", (): void => {
    const chip = createGamingChipArchetype();
    const y = archetypeExtent(chip, "y");
    assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - 0.0033) <= 1e-12);
    for (const axis of ["x", "z"] satisfies ("x" | "z")[])
      assert.ok(Math.abs(archetypeExtent(chip, axis).size - 0.039) <= 1e-12, axis);
    assert.equal(chip.affordance("grip").aperture, 0.039);
    assert.ok(Math.abs(chip.affordance("top").frame.translation.y - 0.0033) <= 1e-12, "chips stack face to face");
  });
});

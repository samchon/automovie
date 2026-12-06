import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createLongCaneArchetype } from "./createLongCaneArchetype";

const INCH: number = 0.0254;

describe("createLongCaneArchetype", (): void => {
  test("holds the cane at the middle of the handle that tops its drawn length", (): void => {
    for (const length of [36 * INCH, 48 * INCH, 60 * INCH]) {
      const cane = createLongCaneArchetype({ length }, 2);
      const y = archetypeExtent(cane, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12);
      const handle = archetypeExtent(cane, "y", ["handle"]);
      assert.ok(Math.abs(handle.high - length) <= 1e-12);
      const grip = cane.affordance("grip");
      assert.ok(Math.abs(grip.frame.translation.y - (handle.low + handle.high) / 2) <= 1e-12);
      assert.ok(Math.abs((grip.length ?? 0) - handle.size) <= 1e-12);
      assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(cane, "x", ["handle"]).size) <= 1e-12, "around the handle");
    }
  });

  test("runs a red foot up from the floor tip to the white shaft", (): void => {
    const cane = createLongCaneArchetype({}, 0);
    assert.ok(Math.abs(archetypeExtent(cane, "y", ["shaft"]).high - archetypeExtent(cane, "y", ["white"]).low) <= 1e-12);
    assert.equal(cane.affordance("tip").frame.translation.y, 0);
  });
});

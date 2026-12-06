import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createBanknoteArchetype } from "./createBanknoteArchetype";

describe("createBanknoteArchetype", (): void => {
  test("lays a US note flat: 156 mm along X, 66.3 mm along Z, 0.11 mm thick, 1 g", (): void => {
    const note = createBanknoteArchetype();
    for (const [axis, low, high] of [
      ["x", -0.078, 0.078],
      ["y", 0, 0.00011],
      ["z", -0.03315, 0.03315],
    ] satisfies ["x" | "y" | "z", number, number][]) {
      const extent = archetypeExtent(note, axis);
      assert.ok(Math.abs(extent.low - low) <= 1e-12 && Math.abs(extent.high - high) <= 1e-12, axis);
    }
    assert.equal(note.body?.mass, 0.001);
  });

  test("stacks one note's base on another's top face", (): void => {
    const note = createBanknoteArchetype({ id: "note" });
    assert.equal(note.id, "note");
    assert.ok(Math.abs(note.affordance("top").frame.translation.y - archetypeExtent(note, "y").high) <= 1e-12);
    assert.equal(note.affordance("base").frame.translation.y, 0);
  });
});

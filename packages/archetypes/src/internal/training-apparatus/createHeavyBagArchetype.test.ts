import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createHeavyBagArchetype } from "./createHeavyBagArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createHeavyBagArchetype", (): void => {
  test("hangs the bag from its hook at the origin", (): void => {
    const bag = requireArchetypeFixture(createHeavyBagArchetype({ height: 1.3, diameter: 0.35 }, 2));
    near(archetypeExtent(bag, "y").high, 0, "top at the hook");
    near(archetypeExtent(bag, "y").low, -1.3, "bottom a bag's height below");
    assert.deepEqual(bag.affordance("hook").frame.translation, { x: 0, y: 0, z: 0 });
  });

  test("offers the striking target on the bag's front at half its height", (): void => {
    const bag = requireArchetypeFixture(createHeavyBagArchetype({ height: 1.3, diameter: 0.35 }, 3));
    const target = bag.affordance("target");
    near(target.frame.translation.y, -0.65, "half way down");
    near(target.frame.translation.z, archetypeExtent(bag, "z").high, "on the front face");
    assert.equal(target.width, 0.35);
    assert.equal(target.depth, 1.3);
  });
});

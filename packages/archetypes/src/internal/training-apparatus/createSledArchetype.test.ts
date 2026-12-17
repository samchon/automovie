import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createSledArchetype } from "./createSledArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const INCH: number = 0.0254;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createSledArchetype", (): void => {
  test("stands the poles on the base's front, the spacing apart, and pushes them a hand below their tops", (): void => {
    const sled = requireArchetypeFixture(createSledArchetype({ model: "Slice", spacing: 0.5 }, 2));
    const height: number = 37.25 * INCH;
    for (const [side, sign] of [["left", 1], ["right", -1]] satisfies ["left" | "right", number][]) {
      const pole = archetypeExtent(sled, "x", [`${side}Pole`]);
      near((pole.low + pole.high) / 2, (sign * 0.5) / 2, `${side} pole across`);
      near(archetypeExtent(sled, "y", [`${side}Pole`]).low, 0.1, `${side} pole on the base`);
      const hand = sled.affordance(side);
      near(hand.frame.translation.y, height - 0.12, `${side} handle a hand below the top`);
    }
  });

  test("lays the deck on the base, from the origin back along +Z", (): void => {
    const sled = requireArchetypeFixture(createSledArchetype({ model: "Echo Dog" }, 3));
    near(archetypeExtent(sled, "y").low, 0, "on the floor");
    near(archetypeExtent(sled, "z", ["base"]).low, 0, "base from the origin");
    const deck = sled.affordance("deck");
    assert.deepEqual(deck.frame.translation, { x: 0, y: 0.1, z: (36.5 * INCH) / 2 });
    assert.equal(deck.width, 25 * INCH);
  });
});

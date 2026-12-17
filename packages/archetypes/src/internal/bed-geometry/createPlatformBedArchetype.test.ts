import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createPlatformBedArchetype } from "./createPlatformBedArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("createPlatformBedArchetype", (): void => {
  test("raises a double bed's 1.35 m by 1.9 m surface to its height over a base, a headboard 0.4 m over it at -Z", (): void => {
    const bed = requireArchetypeFixture(createPlatformBedArchetype({ kind: "double", height: 0.5, thickness: 0.2 }, 6));
    const surface = bed.affordance("surface");
    near(surface.frame.translation.y, 0.5, "surface");
    assert.equal(surface.width, 1.35);
    assert.equal(surface.depth, 1.9);
    near(archetypeExtent(bed, "y", ["base"]).high, 0.3, "base under the mattress");
    near(archetypeExtent(bed, "y", ["headboard"]).high, 0.9, "headboard top");
    near(archetypeExtent(bed, "z", ["headboard"]).high, -0.95, "headboard behind the head end");
    for (const [id, sign] of [
      ["leftSide", 1],
      ["rightSide", -1],
    ] satisfies ["leftSide" | "rightSide", number][]) {
      const side = bed.affordance(id);
      near(side.frame.translation.x, sign * 0.675, `${id} x`);
      assert.equal(side.width, 1.9);
    }
  });
});

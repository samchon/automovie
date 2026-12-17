import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeIcePatch } from "../../sport/field/AutoMovieArchetypeIcePatch";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";

test("sets the ice bearing to the upper face of its finite contact slab", () => {
  const ice = requireArchetypeFixture(AutoMovieArchetypeIcePatch.create({
    width: 2.4,
    length: 4,
    thickness: 0.025,
  }));
  const surface = ice.affordance("surface");
  assert.deepEqual(surface.frame.translation, { x: 0, y: 0, z: 0 });
  assert.deepEqual([surface.width, surface.depth], [2.4, 4]);
  assert.deepEqual(archetypeExtent(ice, "y", ["ice"]), { low: -0.025, high: 0, size: 0.025 });
  assert.equal(archetypeExtent(ice, "x", ["ice"]).size, 2.4);
  assert.equal(archetypeExtent(ice, "z", ["ice"]).size, 4);
  assert.equal(requireArchetypeFixture(ice.friction("ice", "sole")).kinetic, 0.05);
});
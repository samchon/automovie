import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createPlyoBoxArchetype } from "./createPlyoBoxArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createPlyoBoxArchetype", (): void => {
  test("stands centred on the floor with its top as the jumping surface", (): void => {
    const box = requireArchetypeFixture(createPlyoBoxArchetype({ kind: "wood", height: 0.6, width: 0.7, depth: 0.55 }, 1));
    assert(Math.abs(archetypeExtent(box, "y").low) <= 1e-12, "on the floor");
    assert(Math.abs(archetypeExtent(box, "x").low + archetypeExtent(box, "x").high) <= 1e-12, "centred across");
    const surface = box.affordance("surface");
    assert.deepEqual(surface.frame.translation, { x: 0, y: 0.6, z: 0 });
    assert.equal(surface.width, 0.7);
    assert.equal(surface.depth, 0.55);
  });
});

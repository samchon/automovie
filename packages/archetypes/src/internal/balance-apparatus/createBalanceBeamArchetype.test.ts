import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createBalanceBeamArchetype } from "./createBalanceBeamArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createBalanceBeamArchetype", (): void => {
  test("bulges the section to its widest at mid-depth, narrower at the top and the bottom", (): void => {
    const beam = requireArchetypeFixture(createBalanceBeamArchetype({ width: 0.1, sectionWidth: 0.13, sectionDepth: 0.16, height: 1.25 }, 1));
    near(archetypeExtent(beam, "x", ["beam"]).size, 0.13, "widest section");
    near(archetypeExtent(beam, "y", ["beam"]).low, 1.25 - 0.16, "underside");
    const surface = beam.affordance("surface");
    assert.deepEqual(surface.frame.translation, { x: 0, y: 1.25, z: 0 });
    assert.equal(surface.width, 0.1);
  });

  test("carries the beam on two stands whose feet reach the floor, inside the base", (): void => {
    const beam = requireArchetypeFixture(createBalanceBeamArchetype({ sectionDepth: 0.16, height: 1.25 }, 2));
    for (const name of ["front", "back"]) {
      near(archetypeExtent(beam, "y", [`foot-${name}`]).low, 0, `${name} foot on the floor`);
      near(archetypeExtent(beam, "y", [`stand-${name}`]).low, archetypeExtent(beam, "y", [`foot-${name}`]).high, `${name} stand on its foot`);
      near(archetypeExtent(beam, "y", [`stand-${name}`]).high, archetypeExtent(beam, "y", ["beam"]).low, `${name} stand under the beam`);
    }
  });
});

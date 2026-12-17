import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createPuttingGreenArchetype } from "./createPuttingGreenArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

/** Rules of Golf, Definitions, Hole: 4.25 in (108 mm) across and at least 4 in (101.6 mm) deep. */
const CUP_RADIUS: number = (4.25 * 0.0254) / 2;
const CUP_DEPTH: number = 4 * 0.0254;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("createPuttingGreenArchetype", (): void => {
  test("lays the turf level with the green, the drawn side square", (): void => {
    const green = requireArchetypeFixture(createPuttingGreenArchetype({}, 4));
    const side: number | undefined = green.dimensions.side;
    assert(side !== undefined, "side");
    const turf: string[] = green.parts.map((part) => part.id).filter((id) => id.startsWith("turf"));
    near(archetypeExtent(green, "x", turf).size, side, "x side");
    near(archetypeExtent(green, "z", turf).size, side, "z side");
    near(archetypeExtent(green, "y", turf).high, 0, "turf level");
    assert.equal(green.affordance("green").width, side);
  });

  test("bottoms the cup 4 in below the green under a hole 4.25 in across", (): void => {
    const green = requireArchetypeFixture(createPuttingGreenArchetype({}, 4));
    near(archetypeExtent(green, "y", ["cupBottom"]).high, -CUP_DEPTH, "cup depth");
    near(archetypeExtent(green, "x", ["cupBottom"]).size, 2 * CUP_RADIUS, "cup diameter");
  });
});

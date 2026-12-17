import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createTableTennisTableArchetype } from "./createTableTennisTableArchetype";

/** ITTF Laws 2.1.1 and 2.2.2: the playing surface 2.74 m by 1.525 m, 76 cm above the floor; the net's top 15.25 cm above the surface, its posts 15.25 cm outside the side lines. */
const LENGTH: number = 2.74;
const WIDTH: number = 1.525;
const HEIGHT: number = 0.76;
const NET: number = 0.1525;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("createTableTennisTableArchetype", (): void => {
  test("lays the playing surface 2.74 m by 1.525 m at 76 cm", (): void => {
    const table = requireArchetypeFixture(createTableTennisTableArchetype());
    near(archetypeExtent(table, "z", ["top"]).size, LENGTH, "length");
    near(archetypeExtent(table, "x", ["top"]).size, WIDTH, "width");
    near(archetypeExtent(table, "y", ["top"]).high, HEIGHT, "surface height");
    const surface = table.affordance("surface");
    near(surface.frame.translation.y, HEIGHT, "surface site");
    assert.equal(surface.width, WIDTH);
    assert.equal(surface.depth, LENGTH);
  });

  test("stretches the net 15.25 cm high across the middle, 15.25 cm past each side line", (): void => {
    const table = requireArchetypeFixture(createTableTennisTableArchetype());
    near(archetypeExtent(table, "y", ["net"]).high, HEIGHT + NET, "net top");
    near(archetypeExtent(table, "y", ["net"]).low, HEIGHT, "net on the surface");
    near(archetypeExtent(table, "x", ["net"]).size, WIDTH + 2 * NET, "net span");
    near(table.affordance("net").frame.translation.y, HEIGHT + NET, "net site");
  });

  test("stands four legs from the floor to the top's underside, under the surface", (): void => {
    const table = requireArchetypeFixture(createTableTennisTableArchetype());
    const top = archetypeExtent(table, "y", ["top"]).low;
    const x = archetypeExtent(table, "x", ["top"]);
    const z = archetypeExtent(table, "z", ["top"]);
    for (const leg of ["leg-left-near", "leg-left-far", "leg-right-near", "leg-right-far"]) {
      near(archetypeExtent(table, "y", [leg]).low, 0, `${leg} on the floor`);
      near(archetypeExtent(table, "y", [leg]).high, top, `${leg} under the top`);
      assert(archetypeExtent(table, "x", [leg]).low > x.low && archetypeExtent(table, "x", [leg]).high < x.high, `${leg} under the width`);
      assert(archetypeExtent(table, "z", [leg]).low > z.low && archetypeExtent(table, "z", [leg]).high < z.high, `${leg} under the length`);
    }
  });

  test("marks each end line on the surface", (): void => {
    const table = requireArchetypeFixture(createTableTennisTableArchetype());
    assert.deepEqual(table.affordance("end").frame.translation, { x: 0, y: HEIGHT, z: -LENGTH / 2 });
    assert.deepEqual(table.affordance("far").frame.translation, { x: 0, y: HEIGHT, z: LENGTH / 2 });
  });
});

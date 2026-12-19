import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";

const KINDS = ["cup", "pitcher"] as const;

/** The wall's colliders, one for each of its flat sides. */
const WALL: readonly string[] = Array.from({ length: 16 }, (_, i: number): string => `wall-${i}`);

function near(got: number, wanted: number, label: string, within: number = 1e-12): void {
  assert.ok(Math.abs(got - wanted) <= within, `${label}: ${got}, ${wanted} expected`);
}

test("stands the floor on the ground, closes the wall on it and opens the mouth at the rim", (): void => {
  for (const kind of KINDS) {
    const vessel = requireArchetypeFixture(AutoMovieArchetypePourVessel.create({ kind }, 1));
    const floor = archetypeExtent(vessel, "y", ["floor"]);
    const wall = archetypeExtent(vessel, "y", WALL);
    near(floor.low, 0, `${kind} floor on the ground`);
    near(wall.low, floor.high, `${kind} wall on the floor`, 1e-10);
    near(vessel.affordance("mouth").frame.translation.y, wall.high, `${kind} mouth at the rim`, 1e-10);
  }
});

test("pours a pitcher over its spout's outer tip, at the rim's height", (): void => {
  const pitcher = requireArchetypeFixture(AutoMovieArchetypePourVessel.create({ kind: "pitcher" }, 1));
  const lip = pitcher.affordance("lip").frame.translation;
  near(lip.z, archetypeExtent(pitcher, "z", WALL).high, "the spout's tip", 1e-10);
  near(lip.y, archetypeExtent(pitcher, "y", WALL).high, "at the rim", 1e-10);
});

test("hooks the handle's loop behind the vessel at mid-height, its stubs reaching into the wall", (): void => {
  for (const kind of KINDS) {
    const vessel = requireArchetypeFixture(AutoMovieArchetypePourVessel.create({ kind }, 1));
    const height: number = archetypeExtent(vessel, "y", WALL).high;
    const bar = (axis: "x" | "y" | "z") => archetypeExtent(vessel, axis, ["handle"]);
    const handle = vessel.affordance("handle");
    near(handle.frame.translation.y, height / 2, `${kind} at mid-height`, 1e-10);
    near(handle.frame.translation.z, (bar("z").low + bar("z").high) / 2, `${kind} on the bar`);
    assert.ok(handle.frame.translation.z < archetypeExtent(vessel, "z", WALL).low, `${kind} behind the wall`);
    near(handle.aperture!, bar("x").size, `${kind} closes round the bar`);
    // The loop's clear height lies between the two stubs.
    const low = archetypeExtent(vessel, "y", ["handle-low"]);
    const high = archetypeExtent(vessel, "y", ["handle-high"]);
    near(handle.length!, high.low - low.high, `${kind} loop between the stubs`, 1e-10);
    for (const stub of ["handle-low", "handle-high"]) {
      const z = archetypeExtent(vessel, "z", [stub]);
      near(z.low, (bar("z").low + bar("z").high) / 2, `${kind} ${stub} meets the bar's axis`, 1e-10);
      assert.ok(z.high > archetypeExtent(vessel, "z", WALL).low, `${kind} ${stub} reaches into the wall`);
    }
  }
});

import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { POUR_VESSEL_BANDS } from "./POUR_VESSEL_BANDS";
import { createPourVesselArchetype } from "./createPourVesselArchetype";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

const WALLS: readonly string[] = Array.from({ length: 16 }, (_, i: number): string => `wall-${i}`);

test("draws each vessel's height, diameter and weight inside its read band", (): void => {
  const rows: archetypeBandSweep.IRow[] = [];
  for (const kind of ["cup", "pitcher"] satisfies ("cup" | "pitcher")[]) {
    const bands = POUR_VESSEL_BANDS[kind];
    rows.push(
      { name: `${kind} height`, ...bands.height, measure: (s: number): number => archetypeExtent(createPourVesselArchetype({ kind }, s), "y", WALLS).high },
      { name: `${kind} diameter`, ...bands.diameter, measure: (s: number): number => archetypeExtent(createPourVesselArchetype({ kind }, s), "x", WALLS).size },
      { name: `${kind} mass`, ...bands.mass, measure: (s: number): number => createPourVesselArchetype({ kind }, s).body.mass },
    );
  }
  assert.deepEqual(archetypeBandSweep(rows), []);
});

test("stands the floor on the ground and opens the mouth at the rim", (): void => {
  for (const kind of ["cup", "pitcher"] satisfies ("cup" | "pitcher")[]) {
    const vessel = createPourVesselArchetype({ kind }, 1);
    close(archetypeExtent(vessel, "y", ["floor"]).low, 0, `${kind} floor`);
    const height: number = archetypeExtent(vessel, "y", WALLS).high;
    near(vessel.affordance("mouth").frame.translation, { x: 0, y: height, z: 0 });
  }
});

test("pours a pitcher over its spout's outer lip and a cup over its inner rim", (): void => {
  const pitcher = createPourVesselArchetype({ kind: "pitcher", height: 0.19 }, 1);
  // The read jug is 11 cm across; its spout reaches 0.32 of the radius past the rim.
  near(pitcher.affordance("lip").frame.translation, { x: 0, y: 0.19, z: 0.055 * 1.32 });
  const cup = createPourVesselArchetype({ kind: "cup", diameter: 0.086 }, 1);
  near(cup.affordance("lip").frame.translation, { x: 0, y: 0.055, z: 0.043 - 0.0045 });
  assert.equal(pitcher.name, "pouring pitcher");
  assert.equal(cup.name, "serving cup");
});

test("hooks the handle's loop behind the vessel at mid-height, its stubs reaching into the wall", (): void => {
  for (const [kind, bar, loop, opening] of [
    ["cup", 0.004, 0.034, 0.026],
    ["pitcher", 0.006, 0.066, 0.03],
  ] satisfies ["cup" | "pitcher", number, number, number][]) {
    const vessel = createPourVesselArchetype({ kind }, 1);
    const radius: number = archetypeExtent(vessel, "x", WALLS).size / 2;
    const height: number = archetypeExtent(vessel, "y", WALLS).high;
    const reach: number = radius + opening + bar;
    const handle: IAutoMovieAffordance = vessel.affordance("handle");
    near(handle.frame.translation, { x: 0, y: height / 2, z: -reach });
    assert.equal(handle.grip, "hook");
    assert.equal(handle.length, loop);
    assert.equal(handle.aperture, 2 * bar);
    for (const stub of ["handle-low", "handle-high"]) {
      const z = archetypeExtent(vessel, "z", [stub]);
      close(z.low, -reach, `${kind} ${stub} end`);
      assert.ok(z.high > -radius, `${kind} ${stub} reaches the wall: ${z.high}`);
    }
  }
});

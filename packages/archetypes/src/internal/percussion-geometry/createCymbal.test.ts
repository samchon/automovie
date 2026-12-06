import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCymbal } from "./createCymbal";

const INCH: number = 0.0254;
/** Zildjian's 16 in crash, and the authored 0.85 m plate height within Yamaha's CS650A range. */
const DIAMETER: number = 16 * INCH;
const EDGE: number = 0.85;
const LEGS = ["leg-1", "leg-2", "leg-3"];

function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert(Math.abs(actual - expected) <= tolerance, `${label}: ${actual}, ${expected} expected`);
}

describe("createCymbal", (): void => {
  test("mounts a 16 in plate level, its top at the plate height, the bell rising from its centre", (): void => {
    const cymbal = createCymbal();
    near(archetypeExtent(cymbal, "x", ["plate"]).size, DIAMETER, 1e-9, "plate diameter");
    near(archetypeExtent(cymbal, "y", ["plate"]).high, EDGE, 1e-12, "plate top");
    near(archetypeExtent(cymbal, "y", ["bell"]).low, EDGE, 1e-12, "bell on the plate");
    assert(archetypeExtent(cymbal, "x", ["bell"]).size < DIAMETER / 2, "the bell is the plate's middle");
  });

  test("carries the plate on the mast, the mast on the legs' joint", (): void => {
    const cymbal = createCymbal();
    near(archetypeExtent(cymbal, "y", ["mast"]).high, archetypeExtent(cymbal, "y", ["plate"]).low, 1e-12, "mast under the plate");
    for (const leg of LEGS) assert(archetypeExtent(cymbal, "y", [leg]).high >= archetypeExtent(cymbal, "y", ["mast"]).low - 1e-9, `${leg} meets the mast`);
  });

  test("rests its three feet on the floor, spread evenly round the mast", (): void => {
    const cymbal = createCymbal();
    for (const leg of LEGS) near(archetypeExtent(cymbal, "y", [leg]).low, 0, 1e-9, `${leg} foot on the floor`);
    near(archetypeExtent(cymbal, "y").low, 0, 1e-9, "nothing below the floor");
    const feet = LEGS.map((leg: string): number => {
      const x = archetypeExtent(cymbal, "x", [leg]);
      const z = archetypeExtent(cymbal, "z", [leg]);
      return Math.atan2(Math.abs(x.high) > Math.abs(x.low) ? x.high : x.low, Math.abs(z.high) > Math.abs(z.low) ? z.high : z.low);
    });
    const gaps: number[] = feet.map((a: number, k: number): number => {
      const next: number | undefined = feet[(k + 1) % 3];
      assert(next !== undefined, `foot ${k + 1}`);
      return (((next - a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    });
    for (const gap of gaps) near(gap, (2 * Math.PI) / 3, 0.05, "120 degrees apart");
  });

  test("strikes the rim's upward face at -Z and the bell's top", (): void => {
    const cymbal = createCymbal({ id: "crash" });
    assert.equal(cymbal.id, "crash");
    const edge = cymbal.affordance("edge");
    near(edge.frame.translation.z, -DIAMETER / 2, 1e-12, "edge on the rim");
    near(edge.frame.translation.y, EDGE, 1e-12, "edge on the plate's top");
    near(AutoMovieEngineQuaternion.rotateVector(edge.frame.rotation, AutoMovieEngineVector3.create(0, 1, 0)).y, 1, 1e-12, "edge faces up");
    near(cymbal.affordance("bell").frame.translation.y, archetypeExtent(cymbal, "y", ["bell"]).high, 1e-12, "bell's top");
  });
});

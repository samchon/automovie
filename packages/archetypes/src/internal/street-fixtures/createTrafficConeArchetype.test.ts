import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { archetypeModelSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeModelSweep";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createTrafficConeArchetype } from "./createTrafficConeArchetype";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;

test("draws both of the MUTCD's 18 and 28 in cones", (): void => {
  assert.deepEqual(
    archetypeModelSweep([
      {
        name: "cone height",
        measure: (seed: number): readonly number[] => [archetypeExtent(createTrafficConeArchetype({}, seed), "y").size],
        models: [[18 * AutoMovieArchetypeUnits.INCH], [28 * AutoMovieArchetypeUnits.INCH]],
        source: "MUTCD 6F.64",
      },
    ]),
    [],
  );
});

test("gives a cone Brimar's 13.4 in base per 28 in of height and a handle at its top", (): void => {
  for (const seed of [0, 9]) {
    const cone = createTrafficConeArchetype({}, seed);
    const height: number = archetypeExtent(cone, "y").size;
    near(archetypeExtent(cone, "x", ["base"]).size, (13.4 / 28) * height);
    near(cone.affordance("top").frame.translation.y, height);
  }
});

function near(got: number, wanted: number): void {
  assert.ok(nclose(got, wanted, MM), `${got}, ${wanted} expected`);
}

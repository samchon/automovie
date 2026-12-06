import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { archetypeModelSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeModelSweep";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bowlVesselConstruction } from "./bowlVesselConstruction";

test("draws one read bowl whole: its diameter, height and weight", (): void => {
  assert.deepEqual(
    archetypeModelSweep([
      {
        name: "bowl",
        // IKEA 365+ 16 cm; Sunny Day 18 and cereal bowls.
        models: [
          [0.16, 0.07, 0.44],
          [0.166, 0.079, 0.477],
          [0.122, 0.08, 0.3],
        ],
        source: "IKEA 365+ and Sunny Day bowls",
        tolerance: 1e-12,
        measure: (seed: number): readonly number[] => {
          const bowl = bowlVesselConstruction({}, seed);
          return [archetypeExtent(bowl, "x", ["wallFront"]).size, archetypeExtent(bowl, "y").high, bowl.body.mass];
        },
      },
    ]),
    [],
  );
});

test("lifts the bowl with both hands", (): void => {
  assert.equal(bowlVesselConstruction({ model: "sunnyDay18" }, 1).affordance("body").grip, "two-hand");
});

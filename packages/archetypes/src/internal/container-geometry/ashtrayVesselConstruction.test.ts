import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { archetypeModelSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeModelSweep";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ashtrayVesselConstruction } from "./ashtrayVesselConstruction";

test("draws one read ashtray whole: its diameter, height and weight", (): void => {
  assert.deepEqual(
    archetypeModelSweep([
      {
        name: "ashtray",
        // Nachtmann 10 cm, 3 cm, 258 g; Harris 16.8 cm, 3.5 cm, 1.7 kg.
        models: [
          [0.1, 0.03, 0.258],
          [0.168, 0.035, 1.7],
        ],
        source: "Nachtmann and Harris ashtrays",
        tolerance: 1e-12,
        measure: (seed: number): readonly number[] => {
          const ashtray = ashtrayVesselConstruction({}, seed);
          return [archetypeExtent(ashtray, "x", ["wallFront"]).size, archetypeExtent(ashtray, "y").high, ashtray.body.mass];
        },
      },
    ]),
    [],
  );
});

test("lifts the ashtray in a precision grip", (): void => {
  assert.equal(ashtrayVesselConstruction({}, 1).affordance("body").grip, "precision");
});

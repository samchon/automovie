import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createTablewareArchetype } from "./createTablewareArchetype";

type Kind = "plate" | "platter" | "saucer";

const IKEA_365: string = "IKEA 365+ side plate, plate and serving plates";
/** IKEA's 27 by 15 by 3 cm, Rosenthal's Heritage Midas 33.20 by 21.20 by 3.80 cm, Thomas's Loft 33.80 by 24.00 by 3.10 cm. */
const PLATTERS: string = "IKEA 365+ serving plate, Rosenthal Heritage Midas and Thomas Loft platters";
const SONETTO: string = "Rosenthal Sonetto saucer";

function ware(kind: Kind, seed: number): ReturnType<typeof createTablewareArchetype> {
  return createTablewareArchetype({ kind }, seed);
}

describe("createTablewareArchetype", (): void => {
  test("draws plates, platters and saucers inside their makers' sizes", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        (
          [
            ["plate diameter", 0.2, 0.27, IKEA_365, (s: number) => archetypeExtent(ware("plate", s), "x").size],
            ["plate face height", 0.02, 0.03, IKEA_365, (s: number) => ware("plate", s).affordance("top").frame.translation.y],
            ["platter length", 0.27, 0.338, PLATTERS, (s: number) => archetypeExtent(ware("platter", s), "x").size],
            ["platter width", 0.15, 0.24, PLATTERS, (s: number) => archetypeExtent(ware("platter", s), "z").size],
            ["platter face height", 0.03, 0.038, PLATTERS, (s: number) => archetypeExtent(ware("platter", s), "y").high],
            ["saucer diameter", 0.12, 0.12, SONETTO, (s: number) => archetypeExtent(ware("saucer", s), "x").size],
            ["saucer height", 0.014, 0.014, SONETTO, (s: number) => archetypeExtent(ware("saucer", s), "y").size],
          ] satisfies [string, number, number, string, (s: number) => number][]
        ).map(([name, minimum, maximum, source, measure]) => ({ name, minimum, maximum, source, measure })),
      ),
      [],
    );
  });

  test("pinches a plate's rims at its opposite edges across its whole height", (): void => {
    for (const seed of [0, 1, 2]) {
      const plate = ware("plate", seed);
      const left = plate.affordance("leftRim");
      const right = plate.affordance("rightRim");
      assert.ok(
        Math.abs(left.frame.translation.x - right.frame.translation.x - archetypeExtent(plate, "x").size) <= 1e-9,
      );
      assert.ok(Math.abs((left.aperture ?? 0) - archetypeExtent(plate, "y").size) <= 1e-9);
    }
  });
});

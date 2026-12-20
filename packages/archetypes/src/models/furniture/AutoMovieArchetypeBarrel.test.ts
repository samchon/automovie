import { LOAD_INPUTS } from "../../executable/cases/internal/LOAD_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareStationery } from "../../internal/test/archetypes/prepareStationery";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBarrel } from "./AutoMovieArchetypeBarrel";

type Barrel = ReturnType<typeof prepareStationery>;

const INCH: number = AutoMovieArchetypeUnits.INCH;
const POUND: number = AutoMovieArchetypeUnits.POUND;

const barrel: (kind: "steelDrum" | "keg", seed: number) => Barrel = archetypeDrawOnce(
  (kind: "steelDrum" | "keg", seed: number): Barrel => prepareStationery(AutoMovieArchetypeBarrel.create({ location: { file: "src/models/furniture/AutoMovieArchetypeBarrel.test.ts", line: 18, column: 74 },  ...LOAD_INPUTS[kind] }, seed)),
);

describe("AutoMovieArchetypeBarrel", (): void => {
  test("draws the 50 L DIN keg inside KegLand's 381 +/- 2 mm by 600 +/- 3 mm over every seed", (): void => {
    assert.deepEqual(
      archetypeBandSweep([
        {
          name: "keg diameter",
          minimum: 0.379,
          maximum: 0.383,
          source: "KegLand 50 L DIN, 381 +/- 2 mm",
          measure: (seed: number): number => archetypeExtent(barrel("keg", seed).reader, "x").size,
        },
        {
          name: "keg height",
          minimum: 0.597,
          maximum: 0.603,
          source: "KegLand 50 L DIN, 600 +/- 3 mm",
          measure: (seed: number): number => archetypeExtent(barrel("keg", seed).reader, "y").size,
        },
      ]),
      [],
    );
  });

  test("draws each steel drum 22.5 in across as one of Pipeline Packaging's two drawings, its height with that drawing's weight", (): void => {
    // Pipeline Packaging DWG20459 and DWG20443.
    const drawings: readonly (readonly [number, number])[] = [
      [34.75 * INCH, 38.4 * POUND],
      [35.25 * INCH, 43 * POUND],
    ];
    const seen: Set<number> = new Set();
    for (let seed: number = 0; seed < archetypeBandSweep.SEEDS; ++seed) {
      const drum: Barrel = barrel("steelDrum", seed);
      assert.ok(Math.abs(archetypeExtent(drum.reader, "x").size - 22.5 * INCH) <= 1e-9, `${seed} diameter`);
      const height: number = archetypeExtent(drum.reader, "y").size;
      const index: number = drawings.findIndex(
        ([tall, mass]): boolean => Math.abs(height - tall) <= 1e-9 && Math.abs(drum.model.properties!.mass - mass) <= 1e-9,
      );
      assert.ok(index >= 0, `${seed}: ${height} m, ${drum.model.properties!.mass} kg match no drawing`);
      seen.add(index);
    }
    assert.equal(seen.size, drawings.length, "both drawings are drawn");
  });
});

import { LOAD_INPUTS } from "../../executable/cases/internal/LOAD_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { prepareStationery } from "../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBarrel } from "./AutoMovieArchetypeBarrel";

afterAll(() => compiler.close());

type Barrel = ReturnType<typeof prepareStationery>;

const INCH: number = AutoMovieArchetypeUnits.INCH;
const POUND: number = AutoMovieArchetypeUnits.POUND;

function barrel(kind: "steelDrum" | "keg", seed: number): Barrel {
  return prepareStationery(AutoMovieArchetypeBarrel.create({ ...LOAD_INPUTS[kind] }, seed));
}

function barrelDimensions(kind: "steelDrum" | "keg", seed: number) {
  return requireArchetypeFixture(
    compiler.model.product(
      AutoMovieArchetypeBarrel.create({ ...LOAD_INPUTS[kind] }, seed),
      { type: "dimensions" },
    ),
  );
}

describe("AutoMovieArchetypeBarrel", (): void => {
  test("keeps the weight of a drum in its wall, empty or full", (): void => {
    const drum = (contents?: AutoMovieArchetypeBarrel.IContents) =>
      prepareStationery(AutoMovieArchetypeBarrel.create({
        kind: "steelDrum", sizes: "specimen", diameter: 0.58, height: 0.88, mass: 18, wall: 0.001, contents,
      })).model.properties!;
    // A thin cylinder with two heads about its axis: wall m r^2, each head m r^2 / 2.
    const side = 0.88 * 2 * 0.29;
    const heads = 2 * 0.29 ** 2;
    const shell = 18 * 0.29 ** 2 * (side + heads / 2) / (side + heads);
    const empty = drum();
    assert.ok(Math.abs(empty.inertia.yy - shell) <= 0.02 * shell, `${empty.inertia.yy} ${shell}`);
    // What it holds is weighed by its density, apart from the barrel.
    assert.deepEqual(drum({ mass: 200 }), empty);
  });

  test("draws the 50 L DIN keg inside KegLand's 381 +/- 2 mm by 600 +/- 3 mm over every seed", (): void => {
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          {
            name: "keg diameter",
            minimum: 0.379,
            maximum: 0.383,
            source: "KegLand 50 L DIN, 381 +/- 2 mm",
            measure: (d): number => d.diameter!,
          },
          {
            name: "keg height",
            minimum: 0.597,
            maximum: 0.603,
            source: "KegLand 50 L DIN, 600 +/- 3 mm",
            measure: (d): number => d.height!,
          },
        ],
        (seed: number) => barrelDimensions("keg", seed),
      ),
      [],
    );
    for (const seed of [0, 1, 2]) {
      const keg: Barrel = barrel("keg", seed);
      const d = barrelDimensions("keg", seed);
      assert.ok(Math.abs(archetypeExtent(keg.reader, "x").size - d.diameter!) <= 1e-9, `${seed} diameter`);
      assert.ok(Math.abs(archetypeExtent(keg.reader, "y").size - d.height!) <= 1e-9, `${seed} height`);
    }
  });

  test("draws each steel drum 22.5 in across as one of Pipeline Packaging's two drawings, its height with that drawing's weight", (): void => {
    // Pipeline Packaging DWG20459 and DWG20443.
    const drawings: readonly (readonly [number, number])[] = [
      [34.75 * INCH, 38.4 * POUND],
      [35.25 * INCH, 43 * POUND],
    ];
    const seen: Set<number> = new Set();
    for (let seed: number = 0; seed < archetypeBandSweep.SEEDS; ++seed) {
      const d = barrelDimensions("steelDrum", seed);
      assert.ok(Math.abs(d.diameter! - 22.5 * INCH) <= 1e-9, `${seed} diameter`);
      const height: number = d.height!;
      const index: number = drawings.findIndex(
        ([tall, mass]): boolean => Math.abs(height - tall) <= 1e-9 && Math.abs(d.mass! - mass) <= 1e-9,
      );
      assert.ok(index >= 0, `${seed}: ${height} m, ${d.mass} kg match no drawing`);
      if (!seen.has(index)) {
        const drum: Barrel = barrel("steelDrum", seed);
        assert.ok(Math.abs(archetypeExtent(drum.reader, "x").size - 22.5 * INCH) <= 1e-9, `${seed} geometry diameter`);
        assert.ok(Math.abs(archetypeExtent(drum.reader, "y").size - height) <= 1e-9, `${seed} geometry height`);
        assert.ok(Math.abs(drum.model.properties!.mass - d.mass!) <= 1e-9, `${seed} geometry mass`);
        seen.add(index);
      }
    }
    assert.equal(seen.size, drawings.length, "both drawings are drawn");
  });
});

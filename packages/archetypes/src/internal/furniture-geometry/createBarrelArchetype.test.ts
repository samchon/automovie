import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";

import { archetypeBandSweep } from "../test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { archetypeModelSweep } from "../test/archetypes/archetypeModelSweep";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBarrel } from "../../furniture/AutoMovieArchetypeBarrel";
import { createBarrelArchetype } from "./createBarrelArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

// A millimetre, the tolerance of #3368 for a placed contact.
const MM: number = 1e-3;
const INCH: number = AutoMovieArchetypeUnits.INCH;

test("draws Pipeline Packaging's drums and KegLand's 50 L DIN keg at their sizes and masses", (): void => {
  type Barrel = NonNullable<ReturnType<typeof createBarrelArchetype>["value"]>;
  type Barrels = Readonly<Record<"steelDrum" | "keg", Barrel>>;
  const drawn: Barrels[] = [];
  const barrels = (seed: number): Barrels => (drawn[seed] ??= {
    steelDrum: requireArchetypeFixture(createBarrelArchetype({ kind: "steelDrum" }, seed)),
    keg: requireArchetypeFixture(createBarrelArchetype({ kind: "keg" }, seed)),
  });
  const size = (kind: keyof Barrels, axis: "x" | "y", minimum: number, maximum: number, source: string): archetypeBandSweep.IRow<Barrels> => ({
    name: `${kind} ${axis === "x" ? "diameter" : "height"}`,
    measure: (samples: Barrels): number => archetypeExtent(samples[kind], axis).size,
    minimum,
    maximum,
    source,
  });
  assert.deepEqual(
    [
      ...archetypeBandSweep.measure([
        size("steelDrum", "x", 22.5 * INCH, 22.5 * INCH, "Pipeline Packaging, 22.5 in"),
        size("keg", "x", 0.379, 0.383, "KegLand 50 L DIN, 381 +/- 2 mm"),
        size("keg", "y", 0.597, 0.603, "KegLand 50 L DIN, 600 +/- 3 mm"),
      ], barrels),
      ...archetypeModelSweep.measure([
        {
          name: "steel drum height and mass",
          measure: (samples: Barrels): readonly number[] => {
            const drum: Barrel = samples.steelDrum;
            return [archetypeExtent(drum, "y").size, drum.properties.mass];
          },
          models: [
            [34.75 * INCH, 38.4 * AutoMovieArchetypeUnits.POUND],
            [35.25 * INCH, 43 * AutoMovieArchetypeUnits.POUND],
          ],
          source: "Pipeline Packaging DWG20459 and DWG20443",
        },
      ], barrels),
    ],
    [],
  );
});

test("takes each barrel by two hands at its top rim's ends and stacks on its top inside the rim", (): void => {
  for (const kind of AutoMovieArchetypeBarrel.KINDS)
    for (const seed of [0, 9]) {
      const barrel = requireArchetypeFixture(createBarrelArchetype({ kind }, seed));
      const x = archetypeExtent(barrel, "x");
      const top: number = archetypeExtent(barrel, "y").high;
      for (const [id, rim, out] of [
        ["left", x.high, 1],
        ["right", x.low, -1],
      ] satisfies ["left" | "right", number, number][]) {
        const frame = barrel.affordance(id).frame;
        assert.ok(nclose(frame.translation.x, rim, MM) && nclose(frame.translation.y, top, MM) && nclose(frame.translation.z, 0, MM), `${kind} ${seed} ${id}`);
        assert.ok(AutoMovieCoreQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }).x * out > 1 - 1e-6, `${kind} ${seed} ${id} faces out`);
      }
      const stack = barrel.affordance("top");
      assert.ok(nclose(stack.frame.translation.y, top, MM));
      assert.ok(stack.extent, `${kind} ${seed} top extent`);
      for (const corner of stack.extent) assert.ok(Math.hypot(corner.x, corner.z) <= (x.high - x.low) / 2 + 1e-9);
    }
});

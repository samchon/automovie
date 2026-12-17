import assert from "node:assert/strict";
import { test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { archetypeModelSweep } from "../test/archetypes/archetypeModelSweep";
import { assertArchetypeRefused } from "../test/archetypes/assertArchetypeRefused";
import { createDishArchetype } from "./createDishArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("draws one read bowl or ashtray whole: its diameter, height and weight", (): void => {
  const measure = (kind: "bowl" | "ashtray") => (seed: number): readonly number[] => {
    const dish = requireArchetypeFixture(createDishArchetype(kind, {}, seed));
    return [archetypeExtent(dish, "x", ["wallFront"]).size, archetypeExtent(dish, "y").high, dish.body.mass];
  };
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
        measure: measure("bowl"),
      },
      {
        name: "ashtray",
        // Nachtmann 10 cm, 3 cm, 258 g; Harris 16.8 cm, 3.5 cm, 1.7 kg.
        models: [
          [0.1, 0.03, 0.258],
          [0.168, 0.035, 1.7],
        ],
        source: "Nachtmann and Harris ashtrays",
        tolerance: 1e-12,
        measure: measure("ashtray"),
      },
    ]),
    [],
  );
});

test("refuses a fixed figure that the chosen model owns", (): void => {
  assertArchetypeRefused(createDishArchetype("bowl", { diameter: 0.2 }), { axis: "diameter" });
});

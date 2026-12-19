import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";

const INCH: number = AutoMovieArchetypeUnits.INCH;

test("draws the pole across 49 CFR 38.29's diameters of 1.25 to 1.5 in", (): void => {
  assert.deepEqual(
    archetypeBandSweep([
      {
        name: "pole diameter",
        measure: (seed: number): number =>
          archetypeExtent(requireArchetypeFixture(AutoMovieArchetypeHandhold.create({ kind: "pole" }, seed)), "x").size,
        minimum: 1.25 * INCH,
        maximum: 1.5 * INCH,
        source: "49 CFR 38.29",
      },
    ]),
    [],
  );
});

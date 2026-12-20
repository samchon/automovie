import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";

// HAPPICH's six straps: each loop's drop below the rail, metres, with the mass
// of its own clamping piece, kilograms.
const STRAPS: readonly string[] = [
  "0.625/0.1",
  "0.625/0.125",
  "0.625/0.15",
  "0.673/0.11",
  "0.673/0.135",
  "0.673/0.16",
];

test("draws each hanging strap as one of HAPPICH's six, and every one of them", (): void => {
  const location = {
    file: "src/executable/cases/handholdStraps.test.ts",
    line: 21,
    column: 20,
  } as const;
  const drawn = new Set<string>();
  for (let seed: number = 0; seed < 200; ++seed) {
    const strap = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeHandhold.create(
          { location, ...BUILDING_INPUTS.strap },
          seed,
        ),
      ),
    ).model;
    const rail = strap.model.affordances.find(({ id }) => id === "rail")!;
    const loop = strap.model.affordances.find(({ id }) => id === "strap")!;
    const drop: number = rail.frame.translation.y - loop.frame.translation.y;
    drawn.add(
      `${Number(drop.toFixed(6))}/${Number(strap.properties!.mass.toFixed(6))}`,
    );
  }
  assert.deepEqual([...drawn].sort(), STRAPS);
});

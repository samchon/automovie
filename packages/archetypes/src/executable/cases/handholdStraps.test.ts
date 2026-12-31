import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHandhold } from "../../templates/architecture/AutoMovieArchetypeHandhold";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { asPartCase } from "./internal/asPartCase";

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
  const drawn = new Set<string>();
  for (let seed: number = 0; seed < 200; ++seed) {
    const strap = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        asPartCase("case", AutoMovieArchetypeHandhold.part({ ...BUILDING_INPUTS.strap }), { seed }),
      ),
    ).model;
    const rail = strap.affordances.find(({ id }) => id === "rail")!;
    const loop = strap.affordances.find(({ id }) => id === "strap")!;
    const drop: number = rail.frame.translation.y - loop.frame.translation.y;
    drawn.add(
      `${Number(drop.toFixed(6))}/${Number(strap.properties!.mass.toFixed(6))}`,
    );
  }
  assert.deepEqual([...drawn].sort(), STRAPS);
});

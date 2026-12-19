import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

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
      AutoMovieArchetypeHandhold.create({ kind: "strap" }, seed),
    );
    const drop: number =
      strap.affordance("rail").frame.translation.y -
      strap.affordance("strap").frame.translation.y;
    drawn.add(
      `${Number(drop.toFixed(6))}/${Number(strap.properties.mass.toFixed(6))}`,
    );
  }
  assert.deepEqual([...drawn].sort(), STRAPS);
});

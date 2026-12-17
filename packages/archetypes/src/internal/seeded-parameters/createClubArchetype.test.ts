import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeClub } from "../../weapons/AutoMovieArchetypeClub";
import { createClubArchetype } from "./createClubArchetype";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

const INCH: number = AutoMovieArchetypeUnits.INCH;

test("swings each measured maple bat within a tenth of its moment about the 6 in point", (): void => {
  // Nathan, Smith and Russell 2026 give the moments in ounce square inches.
  const ounceSquareInch: number = AutoMovieArchetypeUnits.OUNCE * INCH * INCH;
  for (const [model, measured] of [
    ["s154", 13354],
    ["s155", 13302],
    ["t153", 13117],
    ["t156", 13527],
  ] satisfies [AutoMovieArchetypeClub.IKindModels["bat"], number][]) {
    const bat = requireArchetypeFixture(createClubArchetype({ kind: "bat", model }));
    const swing: number = requireArchetypeFixture(bat.moment({ x: 0, y: 6 * INCH, z: 0 }, { x: 1, y: 0, z: 0 }));
    const expected: number = measured * ounceSquareInch;
    assert.ok(Math.abs(swing - expected) <= 0.1 * expected, `${model}: ${swing} kg m^2, not ${expected}`);
  }
});

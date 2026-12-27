import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailNear } from "../../../internal/test/archetypes/assertDetailNear";
import { AutoMovieArchetypeAshtray } from "./AutoMovieArchetypeAshtray";

test("high detail melts the rim of an ashtray between its notches", () => {
  const { wall, notches } = AutoMovieArchetypeAshtray.BUILD;
  const rims = Array.from({ length: notches.count }, (_, i) => `rim-${i}`);
  for (const [diameter, height] of [[0.08, 0.025], [0.22, 0.06]] as const) {
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeAshtray.create({ sizes: "specimen", diameter, height, mass: 0.5, ...options }),
      ["floor", ...rims],
      0.5 * wall,
    );
    for (const rim of rims) {
      const top = points(rim).filter(({ y }) => Math.abs(y - height) <= 1e-9);
      assert.ok(top.length > 0, rim);
      // Only the crest of the rounded edge reaches the full height.
      for (const { x, z } of top) assert.ok(Math.abs(Math.hypot(x, z) - (diameter - wall) / 2) <= 2e-4, rim);
    }
  }
});

import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailNear } from "../../../internal/test/archetypes/assertDetailNear";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";

test("high detail hollows the foot of a vase and beads its lip", () => {
  const { wall } = AutoMovieArchetypeVase.BUILD;
  for (const [diameter, height] of [[0.06, 0.15], [0.2, 0.35]] as const) {
    const params = { sizes: "specimen", diameter, height, mass: 1.2 } as const;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeVase.create({ ...params, ...options }), ["floor", "wall"], 0.3 * wall,
    );
    const radii = (part: string) => points(part).map(({ x, z }) => Math.hypot(x, z));
    assert.ok(Math.abs(Math.max(...radii("wall")) - diameter / 2 - 0.25 * wall) <= 1e-9, "bead");
    const middle = points("floor").filter(({ x, z }) => Math.hypot(x, z) <= 1e-9);
    assert.ok(Math.min(...middle.map(({ y }) => y)) > 1e-4, "the middle of the foot clears the table");
  }
});

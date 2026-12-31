import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";
import { assertNear } from "../test/archetypes/assertNear";

test.each([["bound", 0.406], ["plain", 0.41]] as const)(
  "cuts the wooden shield planks to the %s rim and leaves a round hand opening",
  (edge, radius) => {
    const { after } = assertDetailSelection(
      (options) => AutoMovieArchetypeShield.create({ kind: "round", diameter: 0.82, mass: 4.2, edge, ...options }, 1),
      "board",
      [],
    );
    const points = after("board");
    const radii = points.map(({ x, y }) => Math.hypot(x, y));
    assertNear(Math.max(...radii), radius, "outer cut");
    assertNear(Math.min(...radii), 0.067, "hand opening");
    // The grooves stop short of both faces and leave the board joined through the middle.
    assert.ok(points.some(({ z }) => Math.abs(Math.abs(z) - 0.0028) <= 1e-9));
    assertNear(Math.max(...points.map(({ z }) => z)), 0.004, "front face");
  },
);

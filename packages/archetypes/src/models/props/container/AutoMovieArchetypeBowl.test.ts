import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailNear } from "../../../internal/test/archetypes/assertDetailNear";
import { AutoMovieArchetypeBowl } from "./AutoMovieArchetypeBowl";

for (const [diameter, height] of [[0.1, 0.05], [0.3, 0.13]] as const)
  test(`high detail swells the side of a ${diameter} m bowl above its foot ring`, () => {
    const params = { sizes: "specimen", diameter, height, mass: 0.4 } as const;
    const { floor, foot, wall } = AutoMovieArchetypeBowl.BUILD;
    const points = assertDetailNear(
      (options) => AutoMovieArchetypeBowl.create({ ...params, ...options }),
      ["floor", "wall"],
      0.1 * diameter,
    );
    const radius = (part: string, y: number): readonly number[] => points(part)
      .filter((p) => Math.abs(p.y - y) <= 1e-9).map(({ x, z }) => Math.hypot(x, z));
    // The foot stands on a ring, narrower than the bowl's floor.
    const ring = radius("floor", 0);
    assert.ok(Math.min(...ring) > 0.3 * foot * diameter && Math.max(...ring) < 0.5 * foot * diameter);
    // Half way up, the side stands out of the straight line from foot to rim.
    const up = height - floor - wall / 2;
    const side = Math.max(...radius("wall", floor + 0.5 * up));
    assert.ok(Math.abs(side - 0.5 * diameter * (foot + 0.61 * (1 - foot))) <= 1e-9);
    // The lip is rounded, highest in the middle of the wall.
    for (const r of radius("wall", height))
      assert.ok(Math.abs(r - (diameter - wall) / 2) <= 1e-9);
  });

import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeConsole } from "./AutoMovieArchetypeConsole";

for (const [size, width, height, depth, reach] of [
  ["48in", 1.2192, 0.75, 0.86, 0.49],
  ["72in", 1.8288, 0.81, 0.96, 0.54],
] as const)
  test(`the ${size} console keeps the work surface clear of the recessed equipment bay`, () => {
    const detail = assertDetailSelection((options) => AutoMovieArchetypeConsole.create({
      ...options, mass: 85, size, height, depth, reach, slab: 0.03, panel: 0.025,
    }), "equipment", []);
    const half = width / 2;
    const bay = depth - reach;
    assertDrawnBounds(detail, "equipment", [-half, 0, 0], [half, height, bay]);
    assertDrawnBounds(detail, "surface", [-half, height - 0.03, bay], [half, height, depth]);
    assertDrawnBounds(detail, "panel-left", [half - 0.025, 0, bay], [half, height - 0.03, depth]);
    assertDrawnBounds(detail, "panel-right", [-half, 0, bay], [0.025 - half, height - 0.03, depth]);
    const { site } = prepareArchetype(detail.high);
    assertNear(site("top").z, depth - reach / 2, "work centre");
    assertNear(site("edge").z, depth, "front edge");
    const recesses = detail.after("equipment").filter((p) => Math.abs(p.z - 0.74 * bay) < 1e-9);
    for (let row = 0; row < 4; ++row)
      for (let column = 0; column < 3; ++column) {
        const x = column * width / 3 - half;
        const y = row * height / 4;
        assert.ok(recesses.some((p) => p.x > x && p.x < x + width / 3 && p.y > y && p.y < y + height / 4));
      }
  });

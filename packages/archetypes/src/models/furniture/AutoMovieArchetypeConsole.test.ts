import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeConsole } from "./AutoMovieArchetypeConsole";

for (const [size, width, height, depth, reach] of [
  ["48in", 1.2192, 0.75, 0.86, 0.49],
  ["72in", 1.8288, 0.81, 0.96, 0.54],
] as const)
  test(`the ${size} console keeps the work surface clear of the recessed equipment bay`, () => {
    const part = AutoMovieArchetypeConsole.part({
      mass: 85,
      size,
      height,
      depth,
      reach,
      slab: 0.03,
      panel: 0.025,
    });
    assertPartDetail(part, { ports: ["top", "edge"], label: `console-${size}` });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const half = width / 2;
      const extent = fixture.extent("high");
      assertNear(extent.min.x, -half, "min x");
      assertNear(extent.max.x, half, "max x");
      assertNear(extent.min.y, 0, "min y");
      assertNear(extent.max.y, height, "max y");
      assertNear(extent.min.z, 0, "min z");
      assertNear(extent.max.z, depth, "max z");
      assertNear(fixture.port("high", "top").at[2], depth - reach / 2, "work centre");
      assertNear(fixture.port("high", "edge").at[2], depth, "front edge");
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const bay = appearance.parts.find(({ id }) => /bay|equipment/.test(id));
      assert.ok(bay !== undefined, "expected equipment bay part");
    } finally {
      fixture.close();
    }
  });

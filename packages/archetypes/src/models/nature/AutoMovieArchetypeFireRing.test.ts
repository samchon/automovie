import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFireRing as FireRing } from "./AutoMovieArchetypeFireRing";

test("FireRing selects a detailed plate without changing physical parts", () => {
  const ring = FireRing.part({ kind: "campground", plates: 8 });
  assertPartDualDetail({ ring });
});

test("both round and plated campground fire rings stand on the stated wall and keep dual detail", () => {
  const radius: number = 15 * 0.0254;
  const height: number = 8 * 0.0254;
  const wall: number = (3 / 16) * 0.0254;
  for (const options of [{}, { plates: 8 }] as const) {
    const ring = FireRing.part({ kind: "campground", ...options });
    assertPartDualDetail({ ring });
    const fixture = openPartFixture({ ring });
    try {
      const extent = fixture.extent("ring");
      assert.ok(Math.abs(extent.min.y) <= 1e-9, "floor");
      assert.ok(Math.abs(extent.max.y - height) <= 1e-9, "height");
      assert.ok(Math.abs(extent.max.z - radius) <= 1e-9, "outer radius");
      assertTriple(fixture.port("ring", "edge").at, [0, height, radius - wall / 2], "edge");
      assert.ok(fixture.sites("ring").includes("fire"));
    } finally {
      fixture.close();
    }
  }
});

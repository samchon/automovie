import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertDetailSurface } from "../../../internal/test/archetypes/assertDetailSurface";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePoolWater } from "./AutoMovieArchetypePoolWater";

describe("AutoMovieArchetypePoolWater", (): void => {
  test("lays a drawn-only water surface at local Y zero with its stated width and length", (): void => {
    const water = AutoMovieArchetypePoolWater.part({ width: 10, length: 25 });
    const fixture = openPartFixture({
      low: A.use(water),
      high: A.use(water, { detail: "high" }),
    });
    try {
      assertTriple(fixture.port("low", "water").at, [0, 0, 0], "water site");
      assertTriple(fixture.port("low", "water").out, [0, 1, 0], "water normal");
      const extent = fixture.extent("low");
      assert.ok(Math.abs(extent.min.x + 5) <= 1e-12 && Math.abs(extent.max.x - 5) <= 1e-12, "width");
      assert.ok(Math.abs(extent.min.z + 12.5) <= 1e-12 && Math.abs(extent.max.z - 12.5) <= 1e-12, "length");
      assert.ok(Math.abs(extent.max.y) <= 1e-12, "surface top at Y = 0");
      assert.deepEqual(fixture.extent("high"), extent, "high extent matches low");
      assert.deepEqual(fixture.sites("high"), ["water"]);
      assert.equal(
        requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "low" },
            { type: "properties" },
          ),
        ),
        null,
        "drawn-only water carries no mass",
      );
      const highScene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      assert.equal(highScene.parts.length, 1);
      assert.equal(highScene.parts[0]!.geometry.type, "mesh");
      if (highScene.parts[0]!.geometry.type === "mesh") {
        assertDetailSurface(highScene.parts[0]!.geometry.mesh, "water surface", true);
      }
    } finally {
      fixture.close();
    }
  });
});

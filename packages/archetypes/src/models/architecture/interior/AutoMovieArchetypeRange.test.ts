import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";

describe("AutoMovieArchetypeRange", (): void => {
  it("sets each zone at the hob's height, the same as the whole top", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeRange.create({ height: 0.85 }, 1)),
    );
    // A pan lands on each zone.
    for (const id of ["top", "zone1", "zone2", "zone3", "zone4"] as const) {
      const site = model.affordances.find((entry) => entry.id === id);
      assert.ok(site !== undefined, id);
      assert.ok(Math.abs(site.frame.translation.y - 0.85) < 1e-9, id);
    }
  });
});

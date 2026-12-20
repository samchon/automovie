import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";

const LOCATION = {
  file: "src/models/architecture/interior/AutoMovieArchetypeRange.test.ts",
  line: 7,
  column: 1,
} as const;

describe("AutoMovieArchetypeRange", (): void => {
  it("sets each zone at the hob's height, the same as the whole top", (): void => {
    for (const height of [0.85, 0.92])
      for (const seed of [1, 2]) {
        const publication = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeRange.create({ location: LOCATION, height }, seed),
          ),
        );
        const topSite = publication.model.affordances.find(
          ({ id }) => id === "top",
        );
        assert.ok(topSite !== undefined);
        const top = topSite.frame.translation.y;
        assert.ok(Math.abs(top - height) < 1e-9, `top at height ${height}`);
        for (const id of ["zone1", "zone2", "zone3", "zone4"] as const) {
          const zone = publication.model.affordances.find(
            (entry) => entry.id === id,
          );
          assert.ok(zone !== undefined, id);
          // A pan lands on each zone.
          assert.equal(zone.kind, "stack-top", id);
          assert.ok(
            Math.abs(zone.frame.translation.y - top) < 1e-9,
            `${id} at height ${height}`,
          );
        }
      }
  });
});

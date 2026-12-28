import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";

describe("AutoMovieArchetypeRange", (): void => {
  it("sets each zone at the hob's height, the same as the whole top", (): void => {
    readPart(AutoMovieArchetypeRange.part({ height: 0.85 }), (range) => {
      // A pan lands on each zone.
      for (const id of ["top", "zone1", "zone2", "zone3", "zone4"] as const) {
        assert.ok(range.sites().includes(id), id);
        assert.ok(Math.abs(range.port(id).at[1] - 0.85) < 1e-9, id);
      }
    });
  });
});

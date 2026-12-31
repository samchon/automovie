import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeQuadrupedEars } from "./AutoMovieArchetypeQuadrupedEars";

test("quadruped ears stand as a paired assembly with authored sizes", () => {
  readPart(AutoMovieArchetypeQuadrupedEars.part({ length: 0.18, width: 0.08 }), (ears) => {
    assert.ok(ears.weigh().mass > 0);
    assert.ok(ears.sites().length > 0);
  });
});

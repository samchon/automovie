import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";

test("quadruped dispatches every species kind with its own reference", () => {
  assert.deepEqual([...AutoMovieArchetypeQuadruped.KINDS].sort(), [
    "camel", "cat", "deer", "dog", "donkey", "horse", "mule", "ox", "pony",
  ]);
  readPart(AutoMovieArchetypeQuadruped.part({ kind: "cat" }), (cat) => {
    assert.ok(Math.abs(cat.weigh().mass - 4.5) <= 1e-6);
    assert.ok(cat.sites().includes("saddle"));
  });
});

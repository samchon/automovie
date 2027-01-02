import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";
import { AutoMovieArchetypeFoal } from "./AutoMovieArchetypeFoal";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";

test("equid breeds share body proportions but retain their measured masses", () => {
  assert.equal(AutoMovieArchetypeHorse.BODY, AutoMovieArchetypeEquid.BODY);
  for (const [reference, kg] of [
    [AutoMovieArchetypeHorse.REFERENCE, 640],
    [AutoMovieArchetypePony.REFERENCE, 327.5],
    [AutoMovieArchetypeFoal.REFERENCE, 34.31],
  ] as const) {
    assert.equal(reference.body, AutoMovieArchetypeEquid.BODY);
    assert.equal(reference.mass, kg);
  }
});

test("quadruped dispatches every species kind with its own reference", () => {
  assert.deepEqual(AutoMovieArchetypeQuadruped.KINDS, [
    "horse", "pony", "donkey", "mule", "dog", "cat", "ox", "camel", "deer",
  ]);
  assert.deepEqual([...AutoMovieArchetypeQuadruped.KINDS].sort(), [
    "camel", "cat", "deer", "dog", "donkey", "horse", "mule", "ox", "pony",
  ]);
  readPart(AutoMovieArchetypeQuadruped.part({ kind: "cat" }), (cat) => {
    assert.ok(Math.abs(cat.weigh().mass - 4.5) <= 1e-6);
    assert.ok(cat.sites().includes("saddle"));
  });
});

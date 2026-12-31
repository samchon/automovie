import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";

test("a pillow yields over its whole cushion as its author measured it and is rigid without a reading", (): void => {
  // Authored loads and depths: no pillow was measured.
  const squeeze = {
    type: "squeeze",
    area: 0.03,
    readings: [
      { load: 10, depth: 0.03 },
      { load: 50, depth: 0.08 },
    ],
    greatest: 0.11,
    source: "Authored for this test.",
  } as const;
  const yields = (stated: typeof squeeze | undefined) => {
    const publication = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypePillow.create({
          kind: "bed",
          ...AutoMovieArchetypePillow.REFERENCE.bed,
          squeeze: stated,
        }),
      ),
    );
    return {
      parts: publishedParts({ compiler: archetypeFamilyCompiler, publication }, "cushion"),
      read: requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" })),
    };
  };
  const soft = yields(squeeze);
  assert.ok(soft.parts.length > 0);
  assert.deepEqual(soft.read, Object.fromEntries(soft.parts.map((id) => [id, squeeze])));
  assert.deepEqual(yields(undefined).read, {});
});

import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";

test("a meditation cushion takes its author's own panel and yields where its author measured it", (): void => {
  const squeeze = {
    type: "squeeze",
    area: 0.08,
    readings: [
      { load: 100, depth: 0.015 },
      { load: 300, depth: 0.03 },
    ],
    greatest: 0.04,
    source: "Authored for this test.",
  } as const;
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeRitualProps.create({
        kind: "meditationCushion",
        ...AutoMovieArchetypeRitualProps.REFERENCE.meditationCushion,
        diameter: 0.4,
        squeeze,
        build: {
          panel: [
            { at: 0, radius: 0.65 },
            { at: 0.05, radius: 0.87 },
          ],
        },
      }),
    ),
  );
  assert.ok(Math.abs(publication.model.dimensions.faceDiameter! - 0.26) <= 1e-9);
  const parts = publishedParts({ compiler, publication }, "body");
  assert.ok(parts.length > 0);
  assert.deepEqual(
    requireArchetypeFixture(compiler.model.product(publication, { type: "yields" })),
    Object.fromEntries(parts.map((id) => [id, squeeze])),
  );
});

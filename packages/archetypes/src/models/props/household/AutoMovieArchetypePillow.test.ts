import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/props/household/AutoMovieArchetypePillow.test.ts";

describe("AutoMovieArchetypePillow", (): void => {
  test("builds both kinds from their authored layouts", (): void => {
    for (const kind of AutoMovieArchetypePillow.KINDS) {
      const built = compiler.model.compile(
        AutoMovieArchetypePillow.create({
          location: { file: FILE, line: 13, column: 9 },
          kind,
          ...AutoMovieArchetypePillow.REFERENCE[kind],
        }),
      );
      assert.ok(built.success, JSON.stringify(built));
    }
  });

  test("publishes the stated squeeze and is rigid without one", (): void => {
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
    for (const kind of AutoMovieArchetypePillow.KINDS)
      for (const stated of [squeeze, undefined]) {
        const model = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypePillow.create({
              location: { file: FILE, line: 40, column: 13 },
              kind,
              ...AutoMovieArchetypePillow.REFERENCE[kind],
              squeeze: stated,
            }),
          ),
        );
        assert.deepEqual(
          requireArchetypeFixture(
            compiler.model.product(model, { type: "yields" }),
          ),
          stated === undefined
            ? {}
            : Object.fromEntries(
                publishedParts({ compiler, publication: model }, "cushion").map(
                  (id) => [id, stated],
                ),
              ),
        );
      }
  });

  test("reports a seam taller than the stuffed middle", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypePillow.create({
        location: { file: FILE, line: 25, column: 7 },
        kind: "bed",
        ...AutoMovieArchetypePillow.REFERENCE.bed,
        seam: 0.15,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ reason }) => /swell out from the seam/.test(reason)),
      JSON.stringify(built),
    );
  });
});

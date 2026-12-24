import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSeat } from "./AutoMovieArchetypeSeat";

describe("AutoMovieArchetypeSeat", (): void => {
  test("publishes the stated squeeze of the pan and is rigid without one", (): void => {
    // Authored loads and depths: no seat was measured.
    const squeeze = {
      type: "squeeze",
      area: 0.08,
      readings: [
        { load: 100, depth: 0.01 },
        { load: 400, depth: 0.02 },
      ],
      greatest: 0.03,
      source: "Authored for this test.",
    } as const;
    for (const kind of ["armchair", "office"] as const)
      for (const stated of [squeeze, undefined]) {
        const model = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeSeat.create({ kind, mass: 14, squeeze: stated }),
          ),
        );
        assert.deepEqual(
          requireArchetypeFixture(
            compiler.model.product(model, { type: "yields" }),
          ),
          stated === undefined
            ? {}
            : Object.fromEntries(
                publishedParts({ compiler, publication: model }, "seat").map(
                  (id) => [id, stated],
                ),
              ),
        );
      }
  });

  test("stands a column on as many spokes as its form states", (): void => {
    const { office } = AutoMovieArchetypeSeat.FORMS;
    assert.ok(office.base === "column");
    for (const spokes of [4, 5]) {
      const seat = AutoMovieArchetypeSeat.create({
        ...AutoMovieArchetypeSeat.REFERENCE.office,
        form: { ...office, spokes },
        mass: 14,
      });
      requireArchetypeFixture(compiler.model.compile(seat));
      for (const part of ["spoke", "caster"])
        assert.equal(
          seat.parts.filter(({ id }) => id.startsWith(`${part}-`)).length,
          spokes,
        );
    }
  });
});

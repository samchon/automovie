import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LOAD_INPUTS } from "../../executable/cases/internal/LOAD_INPUTS";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";

describe("AutoMovieArchetypeLoad", () => {
  test("adds any stated contents to the crate's tare", () => {
    for (const load of [0, 22.5, 400]) {
      readPart(AutoMovieArchetypeLoad.part({ ...LOAD_INPUTS.crate, load }), (crate) => {
        assert.ok(Math.abs(crate.weigh().mass - (LOAD_INPUTS.crate.mass + load)) <= 1e-9);
      });
    }
  });

  test("reports negative contents and contents beside a filled sack's mass", () => {
    refusePart(
      AutoMovieArchetypeLoad.part({ ...LOAD_INPUTS.crate, load: -1 }),
      /negative|load|range/i,
    );
    refusePart(
      AutoMovieArchetypeLoad.part({ ...LOAD_INPUTS.sack, load: 0.1 }),
      /sack|load|range/i,
    );
  });

  test("publishes the stated squeeze of a sack and is rigid without one", () => {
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
    for (const stated of [squeeze, undefined]) {
      const fixture = openPartFixture({
        sack: AutoMovieArchetypeLoad.part({ ...LOAD_INPUTS.sack, squeeze: stated }),
      });
      try {
        const yields = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "sack" },
            { type: "yields" },
          ),
        );
        if (stated === undefined) assert.deepEqual(yields, {});
        else {
          const values = Object.values(yields);
          assert.ok(values.length >= 1);
          for (const entry of values) assert.deepEqual(entry, stated);
        }
      } finally {
        fixture.close();
      }
    }
  });
});

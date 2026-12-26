import { LOAD_INPUTS } from "../../executable/cases/internal/LOAD_INPUTS";
import { publishedParts } from "../../executable/cases/internal/publishedParts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

function payload(input: typeof LOAD_INPUTS.crate | typeof LOAD_INPUTS.sack, load: number) {
  return compiler.model.compile(AutoMovieArchetypeLoad.create({ ...input, load }));
}

describe("AutoMovieArchetypeLoad", () => {
  test("adds any stated contents to the crate's tare", () => {
    for (const load of [0, 22.5, 400]) {
      const crate = requireArchetypeFixture(payload(LOAD_INPUTS.crate, load));
      assert.ok(Math.abs(crate.model.properties!.mass - (LOAD_INPUTS.crate.mass + load)) <= 1e-12);
    }
  });

  test("reports negative contents and contents beside a filled sack's mass", () => {
    for (const [input, load, ceiling] of [
      [LOAD_INPUTS.crate, -1, null],
      [LOAD_INPUTS.sack, 0.1, 0],
    ] as const) {
      const result = payload(input, load);
      const faults = requireDrawnFaults(result);
      const finding = faults.find((error) =>
        error.segments.at(-1) === "load" && error.value === load,
      );
      assert.ok(finding, input.kind);
      assert.deepEqual(finding.feasible, { kind: "range", minimum: 0, maximum: ceiling, unit: "kg" });
    }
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
      const model = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeLoad.create({ ...LOAD_INPUTS.sack, squeeze: stated }),
        ),
      );
      assert.deepEqual(
        requireArchetypeFixture(compiler.model.product(model, { type: "yields" })),
        stated === undefined
          ? {}
          : Object.fromEntries(
              publishedParts({ compiler, publication: model }, "sack").map((id) => [id, stated]),
            ),
      );
    }
  });
});

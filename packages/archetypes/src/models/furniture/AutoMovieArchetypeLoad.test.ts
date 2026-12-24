import { LOAD_INPUTS } from "../../executable/cases/internal/LOAD_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

function payload(input: typeof LOAD_INPUTS.crate | typeof LOAD_INPUTS.sack, load: number) {
  return compiler.model.compile(AutoMovieArchetypeLoad.create({ location: { file: "src/models/furniture/AutoMovieArchetypeLoad.test.ts", line: 10, column: 33 },  ...input, load }));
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
});

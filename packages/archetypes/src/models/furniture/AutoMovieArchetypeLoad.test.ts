import { LOAD_INPUTS } from "../../executable/cases/internal/LOAD_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";

const maximum = 25;

function payload(input: typeof LOAD_INPUTS.crate | typeof LOAD_INPUTS.sack, load: number) {
  return compiler.model.compile(AutoMovieArchetypeLoad.create({ location: { file: "src/models/furniture/AutoMovieArchetypeLoad.test.ts", line: 12, column: 33 },  ...input, load }));
}

describe("AutoMovieArchetypeLoad", () => {
  test("adds contents to the tare up to the production limit", () => {
    for (const load of [0, maximum - 2.5]) {
      const crate = requireArchetypeFixture(payload(LOAD_INPUTS.crate, load));
      assert.ok(Math.abs(crate.model.properties!.mass - (2.5 + load)) <= 1e-12);
    }
  });

  test("reports the available payload for an empty crate and a filled sack", () => {
    for (const [input, load, ceiling] of [
      [LOAD_INPUTS.crate, -1, maximum - 2.5],
      [LOAD_INPUTS.crate, maximum - 2.5 + 0.1, maximum - 2.5],
      [LOAD_INPUTS.sack, 0.1, 0],
    ] as const) {
      const result = payload(input, load);
      assert.ok(!result.success);
      const finding = result.errors.find((error) =>
        error.segments.at(-1) === "load" && error.value === load,
      );
      assert.ok(finding, input.kind);
      assert.deepEqual(finding.feasible, { kind: "range", minimum: 0, maximum: ceiling, unit: "kg" });
    }
  });
});

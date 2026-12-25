import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

describe("AutoMovieArchetypeSpectacles", (): void => {
  test("names every missing authored measure at once", (): void => {
    for (const field of ["width", "thickness", "mass"] as const) {
      const built = compiler.model.compile(
        AutoMovieArchetypeSpectacles.create(
          { ...AutoMovieArchetypeSpectacles.REFERENCE, [field]: undefined },
          1,
        ),
      );
      const faults = requireDrawnFaults(built, field);
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
    }
  });
});

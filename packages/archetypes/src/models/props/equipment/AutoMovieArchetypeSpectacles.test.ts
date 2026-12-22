import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeSpectacles } from "./AutoMovieArchetypeSpectacles";

const FILE = "src/models/props/equipment/AutoMovieArchetypeSpectacles.test.ts";

describe("AutoMovieArchetypeSpectacles", (): void => {
  test("names every missing authored measure at once", (): void => {
    for (const field of Object.keys(AutoMovieArchetypeSpectacles.REFERENCE)) {
      const built = compiler.model.compile(
        AutoMovieArchetypeSpectacles.create(
          { location: { file: FILE, line: 13, column: 9 }, ...AutoMovieArchetypeSpectacles.REFERENCE, [field]: undefined },
          1,
        ),
      );
      assert.ok(!built.success, field);
      assert.ok(built.errors.some(({ segments }) => segments.includes(field)), field);
    }
  });
});

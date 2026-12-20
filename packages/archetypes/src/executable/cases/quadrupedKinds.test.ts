import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";

import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { QUADRUPED_INPUTS } from "./internal/QUADRUPED_INPUTS";

describe("a four-legged animal of any kind", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS)
    test(`builds a ${kind} of its own kind`, (): void => {
      const result = compiler.model.compile(AutoMovieArchetypeQuadruped.create(QUADRUPED_INPUTS[kind], 3));
      assert.ok(
        result.success,
        result.success
          ? ""
          : result.errors.map(({ reason }) => reason).join("\n"),
      );
      assert.equal(result.value.model.archetype, kind);
    });
});

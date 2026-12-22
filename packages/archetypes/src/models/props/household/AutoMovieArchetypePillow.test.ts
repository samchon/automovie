import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePillow } from "./AutoMovieArchetypePillow";

const FILE = "src/models/props/household/AutoMovieArchetypePillow.test.ts";

describe("AutoMovieArchetypePillow", (): void => {
  test("builds both kinds from their authored layouts", (): void => {
    for (const kind of AutoMovieArchetypePillow.KINDS) {
      const built = compiler.model.compile(
        AutoMovieArchetypePillow.create({
          location: { file: FILE, line: 14, column: 9 },
          kind,
          ...AutoMovieArchetypePillow.REFERENCE[kind],
        }, 1),
      );
      assert.ok(built.success);
    }
  });

  test("refuses a seam taller than the swelling allows", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypePillow.create({
        location: { file: FILE, line: 27, column: 7 },
        kind: "bed",
        ...AutoMovieArchetypePillow.REFERENCE.bed,
        seam: 0.1,
      }, 1),
    );
    assert.ok(!built.success);
  });
});

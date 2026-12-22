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
          location: { file: FILE, line: 13, column: 9 },
          kind,
          ...AutoMovieArchetypePillow.REFERENCE[kind],
        }),
      );
      assert.ok(built.success, JSON.stringify(built));
    }
  });

  test("refuses a seam taller than the stuffed middle", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypePillow.create({
        location: { file: FILE, line: 25, column: 7 },
        kind: "bed",
        ...AutoMovieArchetypePillow.REFERENCE.bed,
        seam: 0.15,
      }),
    );
    assert.ok(!built.success);
    assert.ok(
      built.errors.some(({ reason }) => /swell out from the seam/.test(reason)),
      JSON.stringify(built),
    );
  });
});

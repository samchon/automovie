import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeBlanket } from "./AutoMovieArchetypeBlanket";

const FILE = "src/models/props/household/AutoMovieArchetypeBlanket.test.ts";

describe("AutoMovieArchetypeBlanket", (): void => {
  test("builds every kind from its authored layout", (): void => {
    for (const kind of AutoMovieArchetypeBlanket.KINDS) {
      const built = compiler.model.compile(
        AutoMovieArchetypeBlanket.create({
          location: { file: FILE, line: 14, column: 9 },
          kind,
          ...AutoMovieArchetypeBlanket.REFERENCE[kind],
        }, 1),
      );
      assert.ok(built.success);
    }
  });

  test("refuses a blanket thicker than half its width", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeBlanket.create({
        location: { file: FILE, line: 27, column: 7 },
        kind: "throw",
        ...AutoMovieArchetypeBlanket.REFERENCE.throw,
        thickness: 0.8,
      }, 1),
    );
    assert.ok(!built.success);
  });
});

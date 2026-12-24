import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeBlanket } from "./AutoMovieArchetypeBlanket";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/props/household/AutoMovieArchetypeBlanket.test.ts";

describe("AutoMovieArchetypeBlanket", (): void => {
  test("builds every kind as the one panel a textile law drapes", (): void => {
    for (const kind of AutoMovieArchetypeBlanket.KINDS) {
      const built = compiler.model.compile(
        AutoMovieArchetypeBlanket.create({
          location: { file: FILE, line: 13, column: 9 },
          kind,
          ...AutoMovieArchetypeBlanket.REFERENCE[kind],
        }),
      );
      assert.ok(built.success, JSON.stringify(built));
      assert.deepEqual(
        built.value.model.parts.map(({ id }) => id),
        ["panel"],
      );
    }
  });

  test("reports a blanket thicker than half its width", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeBlanket.create({
        location: { file: FILE, line: 29, column: 7 },
        kind: "throw",
        ...AutoMovieArchetypeBlanket.REFERENCE.throw,
        thickness: 0.8,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ reason }) => /half width lies on the flat/.test(reason)),
      JSON.stringify(built),
    );
  });
});

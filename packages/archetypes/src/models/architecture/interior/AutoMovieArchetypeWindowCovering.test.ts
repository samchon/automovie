import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

const FILE =
  "src/models/architecture/interior/AutoMovieArchetypeWindowCovering.test.ts";
const REFERENCE = AutoMovieArchetypeWindowCovering.REFERENCE;

describe("AutoMovieArchetypeWindowCovering", (): void => {
  test("builds a curtain from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 14, column: 7 },
        kind: "curtain",
        ...REFERENCE.curtain,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("builds venetian blinds from their authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 25, column: 7 },
        kind: "blinds",
        ...REFERENCE.blinds,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("refuses a blind without slats, naming their count", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 36, column: 7 },
        kind: "blinds",
        ...REFERENCE.blinds,
        slatCount: 0,
      }),
    );
    assert.ok(!built.success);
    assert.ok(
      built.errors.some(({ segments }) => segments.includes("slatCount")),
    );
  });
});

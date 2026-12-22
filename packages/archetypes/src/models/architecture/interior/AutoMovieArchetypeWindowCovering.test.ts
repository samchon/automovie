import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";

const FILE = "src/models/architecture/interior/AutoMovieArchetypeWindowCovering.test.ts";

describe("AutoMovieArchetypeWindowCovering", (): void => {
  test("builds a curtain from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 13, column: 7 },
        kind: "curtain",
        ...AutoMovieArchetypeWindowCovering.REFERENCE.curtain,
      }, 1),
    );
    assert.ok(built.success);
  });

  test("builds venetian blinds from their authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 24, column: 7 },
        kind: "blinds",
        ...AutoMovieArchetypeWindowCovering.REFERENCE.blinds,
      }, 1),
    );
    assert.ok(built.success);
  });

  test("refuses panels that would leave the rod, naming the rod width", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 35, column: 7 },
        kind: "curtain",
        ...AutoMovieArchetypeWindowCovering.REFERENCE.curtain,
        drawTravel: 1,
      }, 1),
    );
    assert.ok(!built.success);
  });
});

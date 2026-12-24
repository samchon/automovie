import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

const { REFERENCE } = AutoMovieArchetypeCello;

const instrument = (
  kind: AutoMovieArchetypeCello.Kind,
  dimensions: Partial<Record<AutoMovieArchetypeCello.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeCello.create({
    location: {
      file: "src/models/music/AutoMovieArchetypeCello.test.ts",
      line: 14,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeCello", (): void => {
  test("builds the cello and the bow from their reference layouts", (): void => {
    for (const kind of ["cello", "bow"] as const)
      assert.ok(compiles(instrument(kind, REFERENCE[kind])), kind);
  });

  test("reports the measures of the other kind", (): void => {
    assert.ok(!compiles(instrument("cello", REFERENCE.bow)));
  });

  test("reports a waist wider than the upper bout", (): void => {
    const cello = { ...REFERENCE.cello, waist: 0.4 };
    assert.ok(!compiles(instrument("cello", cello)));
  });
});

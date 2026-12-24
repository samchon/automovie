import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeClinicalMedical } from "./AutoMovieArchetypeClinicalMedical";

const { REFERENCE } = AutoMovieArchetypeClinicalMedical;
const KINDS = [
  "stethoscope",
  "syringe",
  "needleCap",
  "medicalThermometer",
  "bandageRoll",
  "stretcher",
] as const;

const equipment = (
  kind: AutoMovieArchetypeClinicalMedical.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypeClinicalMedical.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeClinicalMedical.create({
    location: {
      file: "src/models/props/equipment/AutoMovieArchetypeClinicalMedical.test.ts",
      line: 24,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeClinicalMedical", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      assert.ok(compiles(equipment(kind, REFERENCE[kind])), kind);
  });

  test("reports the measures of another kind", (): void => {
    assert.ok(!compiles(equipment("syringe", REFERENCE.stretcher)));
  });

  test("reports a cap shorter than the needle", (): void => {
    const cap = { ...REFERENCE.needleCap, capLength: 0.01 };
    assert.ok(!compiles(equipment("needleCap", cap)));
  });
});

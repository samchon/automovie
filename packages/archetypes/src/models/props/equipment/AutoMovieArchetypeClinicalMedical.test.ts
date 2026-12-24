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
  dimensions: Omit<
    AutoMovieArchetypeClinicalMedical.IStethoscopeParams & { sag?: number },
    "location" | "kind" | "build"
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

  test("hangs a measured tube from its yoke with the chestpiece on it", (): void => {
    const tube = { stretch: null, bend: 0.002, twist: 0.001, damping: 0.9, source: "test" };
    const limp = equipment("stethoscope", { ...REFERENCE.stethoscope, tube });
    assert.ok(compiles(limp));
    const stem = limp.parts.find(({ id }) => id === "stem")!;
    assert.deepEqual(stem.yields, {
      type: "cord",
      matter: tube,
      held: ["tubeRoot"],
      carries: ["diaphragm", "chest", "chestStem"],
    });
  });

  test("slings a stretcher's canvas and keeps it off the ground", (): void => {
    const slung = (sag: number) =>
      equipment("stretcher", { ...REFERENCE.stretcher, sag });
    assert.ok(compiles(slung(0.06)));
    assert.ok(!compiles(slung(0.2)));
  });

  test("reports the measures of another kind", (): void => {
    assert.ok(!compiles(equipment("syringe", REFERENCE.stretcher)));
  });

  test("reports a cap shorter than the needle", (): void => {
    const cap = { ...REFERENCE.needleCap, capLength: 0.01 };
    assert.ok(!compiles(equipment("needleCap", cap)));
  });
});

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeComputerMouse } from "./AutoMovieArchetypeComputerMouse";

const { mouse, mousepad } = AutoMovieArchetypeComputerMouse.REFERENCE;

const device = (
  kind: AutoMovieArchetypeComputerMouse.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypeComputerMouse.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeComputerMouse.create({
    location: {
      file: "src/models/props/instrument/AutoMovieArchetypeComputerMouse.test.ts",
      line: 16,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeComputerMouse", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(device("mouse", mouse)));
    assert.ok(compiles(device("mousepad", mousepad)));
  });

  test("reports a click longer than its plate is thick", (): void => {
    assert.ok(!compiles(device("mouse", { ...mouse, clickTravel: 0.006 })));
  });

  test("reports the measures of the other kind", (): void => {
    assert.ok(!compiles(device("mousepad", mouse)));
  });
});

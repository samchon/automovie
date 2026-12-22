import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeGamepad } from "./AutoMovieArchetypeGamepad";

const reference = AutoMovieArchetypeGamepad.REFERENCE;

const gamepad = (
  dimensions: Readonly<Record<AutoMovieArchetypeGamepad.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGamepad.create({
    location: {
      file: "src/models/props/instrument/AutoMovieArchetypeGamepad.test.ts",
      line: 13,
      column: 3,
    },
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeGamepad", (): void => {
  test("builds from its reference layout", (): void => {
    assert.ok(compiles(gamepad(reference)));
  });

  test("refuses sticks set wider than the body", (): void => {
    assert.ok(!compiles(gamepad({ ...reference, stickSpread: 0.2 })));
  });

  test("refuses a button that sinks into the body", (): void => {
    assert.ok(!compiles(gamepad({ ...reference, buttonTravel: 0.005 })));
  });
});

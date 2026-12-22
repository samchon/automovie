import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";

const { mound, vessel } = AutoMovieArchetypeClayWorkpiece.REFERENCE;
const FILE = "src/models/props/household/AutoMovieArchetypeClayWorkpiece.test.ts";

type Changes = Partial<
  Record<AutoMovieArchetypeClayWorkpiece.Dimension, number>
>;

const lump = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeClayWorkpiece.create({
    location: { file: FILE, line: 16, column: 3 },
    kind: "mound",
    ...mound,
    ...changes,
  });

const pot = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeClayWorkpiece.create({
    location: { file: FILE, line: 24, column: 3 },
    kind: "vessel",
    ...vessel,
    ...changes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeClayWorkpiece", (): void => {
  test("builds each form from its reference layout", (): void => {
    assert.ok(compiles(lump()));
    assert.ok(compiles(pot()));
  });

  test("refuses a wall on a solid mound", (): void => {
    assert.ok(!compiles(lump({ wallThickness: vessel.wallThickness })));
  });

  test("refuses walls that close the vessel", (): void => {
    assert.ok(!compiles(pot({ wallThickness: vessel.rimDiameter })));
  });
});

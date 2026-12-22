import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeGardenTool } from "./AutoMovieArchetypeGardenTool";

const { handTrowel, pruningShears, seedling, seedlingPlug, nurseryPot } =
  AutoMovieArchetypeGardenTool.REFERENCE;
const FILE = "src/models/props/tool/AutoMovieArchetypeGardenTool.test.ts";

type Changes = Partial<Record<AutoMovieArchetypeGardenTool.Dimension, number>>;

const trowel = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 15, column: 3 },
    kind: "handTrowel",
    ...handTrowel,
    ...changes,
  });

const shears = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 23, column: 3 },
    kind: "pruningShears",
    ...pruningShears,
    ...changes,
  });

const potted = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 31, column: 3 },
    kind: "seedling",
    ...seedling,
    ...changes,
  });

const plug = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 39, column: 3 },
    kind: "seedlingPlug",
    ...seedlingPlug,
    ...changes,
  });

const pot = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGardenTool.create({
    location: { file: FILE, line: 47, column: 3 },
    kind: "nurseryPot",
    ...nurseryPot,
    ...changes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeGardenTool", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(trowel()));
    assert.ok(compiles(shears()));
    assert.ok(compiles(potted()));
    assert.ok(compiles(plug()));
    assert.ok(compiles(pot()));
  });

  test("refuses a dimension of another kind", (): void => {
    assert.ok(!compiles(trowel({ opening: pruningShears.opening })));
    assert.ok(!compiles(shears({ potWall: nurseryPot.potWall })));
    assert.ok(!compiles(pot({ stemHeight: seedling.stemHeight })));
    assert.ok(!compiles(plug({ potHeight: nurseryPot.potHeight })));
  });

  test("refuses thick grips inside the blades' sweep", (): void => {
    assert.ok(!compiles(shears({ gripLength: pruningShears.handleLength })));
  });
});

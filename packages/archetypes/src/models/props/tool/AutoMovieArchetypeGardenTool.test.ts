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

  test("reports a dimension of another kind", (): void => {
    assert.ok(!compiles(trowel({ opening: pruningShears.opening })));
    assert.ok(!compiles(shears({ potWall: nurseryPot.potWall })));
    assert.ok(!compiles(pot({ stemHeight: seedling.stemHeight })));
    assert.ok(!compiles(plug({ potHeight: nurseryPot.potHeight })));
  });

  test("reads the grips' own shapes to keep them apart", (): void => {
    const withGrip = (out: number): IAutoMovieModelDeclaration =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 75, column: 7 },
        kind: "pruningShears",
        ...pruningShears,
        form: {
          grip: [
            { back: 1, size: 1, out },
            { back: 0, size: 1, out: 1 },
          ],
        },
      });
    assert.ok(compiles(withGrip(0.6)));
    assert.ok(!compiles(withGrip(0.4)));
  });

  test("reports blades too thick for the grips that carry them", (): void => {
    assert.ok(!compiles(shears({ bladeThickness: 0.005 })));
  });

  test("grows as many leaves as its author plants", (): void => {
    for (const count of [1, 3, 6])
      assert.ok(
        compiles(
          AutoMovieArchetypeGardenTool.create({
            location: { file: FILE, line: 99, column: 13 },
            kind: "seedling",
            ...seedling,
            form: { whorls: [{ up: 0.8, size: 1, count, turn: 15 }] },
          }),
        ),
      );
    assert.ok(
      compiles(
        AutoMovieArchetypeGardenTool.create({
          location: { file: FILE, line: 109, column: 9 },
          kind: "seedling",
          ...seedling,
          form: { whorls: [] },
        }),
      ),
    );
  });

  test("reports a short plant whose leaves hang into the soil", (): void => {
    const short = (leafRise: number): IAutoMovieModelDeclaration =>
      AutoMovieArchetypeGardenTool.create({
        location: { file: FILE, line: 122, column: 7 },
        kind: "seedling",
        ...seedling,
        stemHeight: 0.03,
        form: { leafRise },
      });
    assert.ok(compiles(short(0.5)));
    assert.ok(!compiles(short(-1.2)));
  });

  test("paints a part in its author's color", (): void => {
    const declaration = AutoMovieArchetypeGardenTool.create({
      location: { file: FILE, line: 133, column: 25 },
      kind: "nurseryPot",
      ...nurseryPot,
      colors: { pot: "#a5512f" },
    });
    assert.ok(declaration.parts.every(({ color }) => color === "#a5512f"));
  });

  test("reports thick grips inside the blades' sweep", (): void => {
    assert.ok(!compiles(shears({ gripLength: pruningShears.handleLength })));
  });
});

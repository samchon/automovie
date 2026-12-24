import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";

const { meditationCushion, prayerMat, incenseStick, incenseBurner } =
  AutoMovieArchetypeRitualProps.REFERENCE;
type Changes = Partial<Record<AutoMovieArchetypeRitualProps.Dimension, number>>;

const cushion = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "meditationCushion",
    ...meditationCushion,
    ...changes,
  });

const mat = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "prayerMat",
    ...prayerMat,
    ...changes,
  });

const stick = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "incenseStick",
    ...incenseStick,
    ...changes,
  });

const burner = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeRitualProps.create({
    kind: "incenseBurner",
    ...incenseBurner,
    ...changes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeRitualProps", (): void => {
  test("builds each prop from its reference layout", (): void => {
    assert.ok(compiles(cushion()));
    assert.ok(compiles(mat()));
    assert.ok(compiles(stick()));
    assert.ok(compiles(burner()));
  });

  test("reports a dimension of another prop", (): void => {
    assert.ok(!compiles(cushion({ thickness: prayerMat.thickness })));
    assert.ok(!compiles(mat({ diameter: meditationCushion.diameter })));
    assert.ok(!compiles(stick({ ashDepth: incenseBurner.ashDepth })));
    assert.ok(!compiles(burner({ bareLength: incenseStick.bareLength })));
  });

  test("reports ash above the bowl's rim", (): void => {
    assert.ok(!compiles(burner({ ashDepth: incenseBurner.height })));
  });
});

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCoin } from "./AutoMovieArchetypeCoin";

const { REFERENCE, STANDARDS } = AutoMovieArchetypeCoin;

const coin = (
  sizes: Readonly<Record<AutoMovieArchetypeCoin.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeCoin.create({
    location: {
      file: "src/models/props/equipment/AutoMovieArchetypeCoin.test.ts",
      line: 13,
      column: 3,
    },
    ...sizes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeCoin", (): void => {
  test("builds the reference and every standard coin", (): void => {
    for (const sizes of [REFERENCE, ...Object.values(STANDARDS)])
      assert.ok(compiles(coin(sizes)));
  });

  test("reports a coin without mass", (): void => {
    assert.ok(!compiles(coin({ ...REFERENCE, mass: 0 })));
  });

  test("reports a pellet", (): void => {
    assert.ok(!compiles(coin({ ...REFERENCE, thickness: 0.013 })));
  });
});

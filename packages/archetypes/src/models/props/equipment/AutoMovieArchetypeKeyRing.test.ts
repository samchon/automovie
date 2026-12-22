import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeKeyRing } from "./AutoMovieArchetypeKeyRing";

const reference = AutoMovieArchetypeKeyRing.REFERENCE;

const bunch = (
  params: Omit<AutoMovieArchetypeKeyRing.IParams, "location">,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeKeyRing.create({
    location: {
      file: "src/models/props/equipment/AutoMovieArchetypeKeyRing.test.ts",
      line: 13,
      column: 3,
    },
    ...params,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeKeyRing", (): void => {
  test("builds one key, five keys and three by default", (): void => {
    for (const keyCount of [undefined, 1, 5])
      assert.ok(compiles(bunch({ ...reference, keyCount })));
    assert.equal(bunch(reference).joints?.length, 3);
  });

  test("refuses a wire thicker than the bow's hole", (): void => {
    assert.ok(!compiles(bunch({ ...reference, wireDiameter: 0.007 })));
  });

  test("refuses keys too thick to hang side by side", (): void => {
    assert.ok(!compiles(bunch({ ...reference, keyThickness: 0.004 })));
  });
});

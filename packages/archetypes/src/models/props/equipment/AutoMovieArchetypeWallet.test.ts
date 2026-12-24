import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeWallet } from "./AutoMovieArchetypeWallet";

const reference = AutoMovieArchetypeWallet.REFERENCE;

const wallet = (
  params: Omit<AutoMovieArchetypeWallet.IParams, "location">,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWallet.create({
    location: {
      file: "src/models/props/equipment/AutoMovieArchetypeWallet.test.ts",
      line: 13,
      column: 3,
    },
    ...params,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeWallet", (): void => {
  test("builds closed, half open and fully open", (): void => {
    for (const openAngle of [0, 90, 175])
      assert.ok(compiles(wallet({ ...reference, openAngle })));
  });

  test("reports an opening past the fold's limit", (): void => {
    assert.ok(!compiles(wallet({ ...reference, openAngle: 178 })));
  });

  test("reports a pocket too narrow for a bank card", (): void => {
    assert.ok(!compiles(wallet({ ...reference, width: 0.1 })));
  });

  test("takes an author's own leather and pocket", (): void => {
    const own = { ...reference, leather: 0.001, pocketWidth: 0.095, pocketDrop: 0.012 };
    assert.ok(compiles(wallet(own)));
    assert.ok(!compiles(wallet({ ...own, leather: 0.003 })));
  });
});

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCookingPot } from "./AutoMovieArchetypeCookingPot";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

describe("AutoMovieArchetypeCookingPot", () => {
  test("declares a lid that is laid aside as a thing without joints", () => {
    const lid = AutoMovieArchetypeCookingPot.createLid({ diameter: 0.2, mass: 0.3 });
    assert.ok(compiles(lid));
    assert.equal(lid.joints, undefined);
    assert.deepEqual(names(lid.sites), ["lidGrip", "seat"]);
  });
});

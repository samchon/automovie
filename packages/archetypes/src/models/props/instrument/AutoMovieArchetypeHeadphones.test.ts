import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeHeadphones } from "./AutoMovieArchetypeHeadphones";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

describe("AutoMovieArchetypeHeadphones", () => {
  test("carries its arms and cups on a band that widens", () => {
    for (const kind of ["overEar", "onEar"] as const) {
      const pair = AutoMovieArchetypeHeadphones.create({
        kind,
        ...AutoMovieArchetypeHeadphones.REFERENCE[kind],
        spread: 0.02,
      });
      assert.ok(compiles(pair));
      assert.deepEqual(names(pair.joints), [
        "cupSwivel",
        "cupSwivelRight",
        "headbandStretch",
        "headbandStretchRight",
      ]);
      assert.deepEqual(
        pair.joints?.filter(({ id }) => id.startsWith("cup")).map(({ rides }) => rides),
        ["headbandStretch", "headbandStretchRight"],
      );
    }
  });
});

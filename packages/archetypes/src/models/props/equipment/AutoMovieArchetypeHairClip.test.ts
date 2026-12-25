import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeHairClip } from "./AutoMovieArchetypeHairClip";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

const { REFERENCE } = AutoMovieArchetypeHairClip;

describe("AutoMovieArchetypeHairClip", () => {
  test("parts a pin and widens a headband only by a stated way", () => {
    for (const make of [
      (spread?: number) =>
        AutoMovieArchetypeHairClip.create({
          kind: "bobbyPin",
          ...REFERENCE.bobbyPin,
          ...(spread === undefined ? {} : { spread }),
        }),
      (spread?: number) =>
        AutoMovieArchetypeHairClip.create({
          kind: "headband",
          ...REFERENCE.headband,
          ...(spread === undefined ? {} : { spread }),
        }),
    ]) {
      assert.equal(make().bends, undefined);
      const springy = make(0.004);
      assert.ok(compiles(springy));
      assert.deepEqual(names(springy.bends), ["spreadBend"]);
      assert.deepEqual(names(springy.rig?.channels), ["spread"]);
    }
  });
});

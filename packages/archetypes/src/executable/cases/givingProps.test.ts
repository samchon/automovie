import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeLoad } from "../../internal/models/furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypeTightrope } from "../../internal/models/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeHammock } from "../../internal/models/props/household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeCraftTool } from "../../internal/models/props/tool/AutoMovieArchetypeCraftTool";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";

/** Things that give by a stated way, and the channel that says how far. */
const GIVING: Readonly<
  Record<
    string,
    { create: (way?: number) => IAutoMovieModelDeclaration; way: number; by: string }
  >
> = {
  sack: {
    create: (sag) =>
      AutoMovieArchetypeLoad.create({
        kind: "sack", length: 0.8, height: 0.12, depth: 0.5, mass: 40, sag,
      }),
    way: 0.1,
    by: "sackSag",
  },
  tightrope: {
    create: (sag) =>
      AutoMovieArchetypeTightrope.create({
        ...AutoMovieArchetypeTightrope.REFERENCE, sag,
      }),
    way: 0.12,
    by: "wireSag",
  },
  hammock: {
    create: (laden) =>
      AutoMovieArchetypeHammock.create({ ...AutoMovieArchetypeHammock.REFERENCE, laden }),
    way: AutoMovieArchetypeHammock.REFERENCE.sag + 0.15,
    by: "load",
  },
  paintbrush: {
    create: (give) => AutoMovieArchetypeCraftTool.create({ kind: "paintbrush", give }),
    way: 0.004,
    by: "lean",
  },
};

describe("things that give", () => {
  for (const [name, { create, way, by }] of Object.entries(GIVING))
    test(`a ${name} gives by its channel only when its way is stated`, () => {
      const stiff = create();
      assert.deepEqual([stiff.bends, stiff.formings, stiff.rig?.channels], [undefined, undefined, undefined]);
      const giving = create(way);
      assert.deepEqual(giving.rig?.channels?.map(({ id }) => id), [by]);
      assert.equal([...(giving.bends ?? []), ...(giving.formings ?? [])].length, 1);
      assert.ok(archetypeFamilyCompiler.model.compile(giving).success);
    });
});

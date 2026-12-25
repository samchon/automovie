import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";
import { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";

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
  "makeup brush": {
    create: (give) =>
      AutoMovieArchetypeMakeupItem.create({
        kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush, give,
      }),
    way: 0.01,
    by: "lean",
  },
  "mascara wand": {
    create: (give) =>
      AutoMovieArchetypeMakeupItem.create({
        kind: "mascaraWand", ...AutoMovieArchetypeMakeupItem.REFERENCE.mascaraWand, give,
      }),
    way: 0.004,
    by: "lean",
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
      assert.ok(compiler.model.compile(giving).success);
    });
});

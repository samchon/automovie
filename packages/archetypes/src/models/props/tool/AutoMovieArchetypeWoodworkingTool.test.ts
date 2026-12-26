import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

const { sandingBlock, measuringTape, chisel } =
  AutoMovieArchetypeWoodworkingTool.REFERENCE;
type Changes = Partial<
  Record<AutoMovieArchetypeWoodworkingTool.Dimension, number>
>;

const block = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    kind: "sandingBlock",
    ...sandingBlock,
    ...changes,
  });

const tape = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    kind: "measuringTape",
    ...measuringTape,
    ...changes,
  });

const cutter = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    kind: "chisel",
    ...chisel,
    ...changes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeWoodworkingTool", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(block()));
    assert.ok(compiles(tape()));
    assert.ok(compiles(cutter()));
  });

  test("reports a dimension of another kind", (): void => {
    assert.ok(!compiles(block({ travel: measuringTape.travel })));
    assert.ok(!compiles(tape({ blockHeight: sandingBlock.blockHeight })));
    assert.ok(!compiles(cutter({ caseWall: measuringTape.caseWall })));
  });

  test("reports a ferrule narrower than its handle", (): void => {
    assert.ok(
      !compiles(cutter({ ferruleDiameter: chisel.handleDiameter * 0.5 })),
    );
  });

  test("reports a blade drawn out further than its leaves reach", (): void => {
    assert.ok(!compiles(tape({ travel: measuringTape.travel * 2 })));
  });

  test("turns a chisel handle from a custom build", (): void => {
    const stock = requireArchetypeFixture(compiler.model.compile(cutter())).model;
    const custom = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeWoodworkingTool.create({
          kind: "chisel",
          ...chisel,
          build: { butt: 0.25, waist: 0.75 },
        }),
      ),
    ).model;
    const handleOf = (model: typeof stock) =>
      model.parts.filter(({ name }) => name === "handle");
    assert.ok(handleOf(custom).length > 0);
    assert.notDeepEqual(handleOf(custom), handleOf(stock));
  });
});

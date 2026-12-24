import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeWoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

const { sandingBlock, measuringTape, chisel } =
  AutoMovieArchetypeWoodworkingTool.REFERENCE;
const FILE = "src/models/props/tool/AutoMovieArchetypeWoodworkingTool.test.ts";

type Changes = Partial<
  Record<AutoMovieArchetypeWoodworkingTool.Dimension, number>
>;

const block = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    location: { file: FILE, line: 17, column: 3 },
    kind: "sandingBlock",
    ...sandingBlock,
    ...changes,
  });

const tape = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    location: { file: FILE, line: 25, column: 3 },
    kind: "measuringTape",
    ...measuringTape,
    ...changes,
  });

const cutter = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeWoodworkingTool.create({
    location: { file: FILE, line: 33, column: 3 },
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
});

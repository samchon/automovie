import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeWoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

const FILE = "src/models/props/tool/AutoMovieArchetypeWoodworkingTool.test.ts";

describe("AutoMovieArchetypeWoodworkingTool", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(
      compiler.model.compile(
        AutoMovieArchetypeWoodworkingTool.create({
          location: { file: FILE, line: 13, column: 9 },
          kind: "sandingBlock",
          ...AutoMovieArchetypeWoodworkingTool.REFERENCE.sandingBlock,
        }),
      ).success,
    );
    assert.ok(
      compiler.model.compile(
        AutoMovieArchetypeWoodworkingTool.create({
          location: { file: FILE, line: 22, column: 9 },
          kind: "measuringTape",
          ...AutoMovieArchetypeWoodworkingTool.REFERENCE.measuringTape,
        }),
      ).success,
    );
    assert.ok(
      compiler.model.compile(
        AutoMovieArchetypeWoodworkingTool.create({
          location: { file: FILE, line: 31, column: 9 },
          kind: "chisel",
          ...AutoMovieArchetypeWoodworkingTool.REFERENCE.chisel,
        }),
      ).success,
    );
  });

  test("refuses a dimension of another kind", (): void => {
    const foreign = {
      ...AutoMovieArchetypeWoodworkingTool.REFERENCE.sandingBlock,
      extension: AutoMovieArchetypeWoodworkingTool.REFERENCE.measuringTape.extension,
    };
    const built = compiler.model.compile(
      AutoMovieArchetypeWoodworkingTool.create({
        location: { file: FILE, line: 47, column: 9 },
        kind: "sandingBlock",
        ...foreign,
      }),
    );
    assert.ok(!built.success);
  });

  test("refuses a ferrule narrower than its handle", (): void => {    const built = compiler.model.compile(
      AutoMovieArchetypeWoodworkingTool.create({
        location: { file: FILE, line: 57, column: 9 },
        kind: "chisel",
        ...AutoMovieArchetypeWoodworkingTool.REFERENCE.chisel,
        ferruleDiameter: AutoMovieArchetypeWoodworkingTool.REFERENCE.chisel.handleDiameter * 0.5,
      }),
    );
    assert.ok(!built.success);
  });
});

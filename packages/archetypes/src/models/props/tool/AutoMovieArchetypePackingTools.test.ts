import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";

const FILE = "src/models/props/tool/AutoMovieArchetypePackingTools.test.ts";

describe("AutoMovieArchetypePackingTools", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(
      compiler.model.compile(
        AutoMovieArchetypePackingTools.create({
          location: { file: FILE, line: 13, column: 9 },
          kind: "boxCutter",
          ...AutoMovieArchetypePackingTools.REFERENCE.boxCutter,
        }),
      ).success,
    );
    assert.ok(
      compiler.model.compile(
        AutoMovieArchetypePackingTools.create({
          location: { file: FILE, line: 22, column: 9 },
          kind: "packingTapeDispenser",
          ...AutoMovieArchetypePackingTools.REFERENCE.packingTapeDispenser,
        }),
      ).success,
    );
  });

  test("refuses a dimension of the other kind", (): void => {
    const foreign = {
      ...AutoMovieArchetypePackingTools.REFERENCE.boxCutter,
      rollDiameter: AutoMovieArchetypePackingTools.REFERENCE.packingTapeDispenser.rollDiameter,
    };
    const built = compiler.model.compile(
      AutoMovieArchetypePackingTools.create({
        location: { file: FILE, line: 37, column: 9 },
        kind: "boxCutter",
        ...foreign,
      }),
    );
    assert.ok(!built.success);
  });

  test("refuses a blade wider than its body", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypePackingTools.create({
        location: { file: FILE, line: 48, column: 9 },
        kind: "boxCutter",
        ...AutoMovieArchetypePackingTools.REFERENCE.boxCutter,
        bladeWidth: AutoMovieArchetypePackingTools.REFERENCE.boxCutter.bodyWidth * 2,
      }),
    );
    assert.ok(!built.success);
  });
});

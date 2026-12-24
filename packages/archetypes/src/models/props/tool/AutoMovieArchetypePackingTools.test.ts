import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";

const FILE = "src/models/props/tool/AutoMovieArchetypePackingTools.test.ts";
const { boxCutter, packingTapeDispenser } =
  AutoMovieArchetypePackingTools.REFERENCE;
type Changes = Partial<
  Record<AutoMovieArchetypePackingTools.Dimension, number>
>;

const cutter = (changes: Changes): boolean =>
  compiler.model.compile(
    AutoMovieArchetypePackingTools.create({
      location: { file: FILE, line: 16, column: 5 },
      kind: "boxCutter",
      ...boxCutter,
      ...changes,
    }),
  ).success;

const dispenser = (changes: Changes): boolean =>
  compiler.model.compile(
    AutoMovieArchetypePackingTools.create({
      location: { file: FILE, line: 26, column: 5 },
      kind: "packingTapeDispenser",
      ...packingTapeDispenser,
      ...changes,
    }),
  ).success;

describe("AutoMovieArchetypePackingTools", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(cutter({}));
    assert.ok(dispenser({}));
  });

  test("reports a dimension of the other kind", (): void => {
    assert.ok(!cutter({ rollDiameter: packingTapeDispenser.rollDiameter }));
    assert.ok(!dispenser({ bladeLength: boxCutter.bladeLength }));
  });

  test("reports a blade wider than its body", (): void => {
    assert.ok(!cutter({ bladeWidth: boxCutter.bodyWidth * 2 }));
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";

const { boxCutter, packingTapeDispenser } =
  AutoMovieArchetypePackingTools.REFERENCE;
type Changes = Partial<
  Record<AutoMovieArchetypePackingTools.Dimension, number>
>;

const cutter = (changes: Changes): boolean =>
  compiler.model.compile(
    AutoMovieArchetypePackingTools.create({
      kind: "boxCutter",
      ...boxCutter,
      ...changes,
    }),
  ).success;

const dispenser = (changes: Changes): boolean =>
  compiler.model.compile(
    AutoMovieArchetypePackingTools.create({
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

  test("honors custom build density on a box cutter", (): void => {
    const light = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePackingTools.create({
          kind: "boxCutter",
          ...boxCutter,
          build: { density: 2, slant: 0.7 },
        }),
      ),
    ).model;
    const heavy = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePackingTools.create({
          kind: "boxCutter",
          ...boxCutter,
          build: { density: 10, slant: 0.7 },
        }),
      ),
    ).model;
    assert.ok(heavy.masses.blade! > light.masses.blade!);
  });
});

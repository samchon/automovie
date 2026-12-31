import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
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
  archetypeFamilyCompiler.model.compile(declaration).success;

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
    const stock = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(cutter())).model;
    const custom = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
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

test("every leaf takes its share of the draw and the last carries the hook", () => {
  for (const leaves of [1, 4]) {
    const travel = leaves * 0.04;
    const measure = prepareArchetype(AutoMovieArchetypeWoodworkingTool.create({
      kind: "measuringTape", ...measuringTape, leaves, travel,
    }));
    assert.deepEqual(measure.affordance("bladeExtension").parts!.slice().sort(), ["hook", `leaf${leaves - 1}`]);
    for (const distance of [0, travel / 2, travel, 0]) {
      const state = { bladeExtension: [distance] };
      for (let i = 0; i < leaves; ++i) {
        const reach = archetypeExtent(measure.reader, "z", [`leaf${i}`], state);
        assertNear(reach.high, measuringTape.caseLength + distance * (i + 1) / leaves, "leaf front");
      }
      assertNear(measure.site("hookTip", state).z - measure.site("hookTip").z, distance, "hook draw");
    }
  }
});

test("rejects a fractional stack before making its leaf joints", () => {
  const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeWoodworkingTool.create({
    kind: "measuringTape", ...measuringTape, leaves: 10.5,
  }));
  assert.ok(!result.success);
  assert.ok(result.errors.some(({ kind, segments, value }) =>
    kind === "range" && segments.at(-1) === "leaves" && value === 10.5));
});

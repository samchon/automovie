import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const REFERENCE = AutoMovieArchetypeOverheadBin.REFERENCE;

describe("AutoMovieArchetypeOverheadBin", (): void => {
  test("moves its latch with the door", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeOverheadBin.create({
          ...REFERENCE,
        }),
      ),
    );
    const latch = model.affordances.find(({ id }) => id === "latch");
    assert.equal(latch?.rides, "doorHinge");
    assert.equal(latch?.travel, REFERENCE.latchTravel);
  });

  test("takes a higher latch on a flatter door", (): void => {
    const compiles = (
      change: Partial<
        Record<AutoMovieArchetypeOverheadBin.AuthoredDimension, number>
      >,
    ): boolean =>
      compiler.model.compile(
        AutoMovieArchetypeOverheadBin.create({
          ...REFERENCE,
          ...change,
        }),
      ).success;
    assert.ok(!compiles({ latchHeight: 0.18 }));
    assert.ok(compiles({ latchHeight: 0.18, bulge: 0.03 }));
  });

  test("names the measurement that is not positive", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeOverheadBin.create({
        ...REFERENCE,
        wall: 0,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(faults.some(({ segments }) => segments.includes("wall")));
  });

  test("sets the latch catch release share from build", (): void => {
    const release = 0.4;
    const declaration = AutoMovieArchetypeOverheadBin.create({
      ...REFERENCE,
      build: { release },
    });
    requireArchetypeFixture(compiler.model.compile(declaration));
    const coupling = declaration.rig?.couplings?.find(({ id }) => id === "latchCatch");
    assert.ok(coupling && coupling.type === "sum" && coupling.while);
    const latchRule = coupling.while.find(
      ({ coordinate }) => "of" in coordinate && coordinate.of === "latch",
    );
    assert.ok(latchRule);
    assert.deepEqual(latchRule.range.most, {
      operator: "*",
      left: release,
      right: { dimension: "latchTravel" },
    });
  });
});

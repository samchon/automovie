import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/architecture/interior/AutoMovieArchetypeOverheadBin.test.ts";
const REFERENCE = AutoMovieArchetypeOverheadBin.REFERENCE;

describe("AutoMovieArchetypeOverheadBin", (): void => {
  test("moves its latch with the door", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeOverheadBin.create({
          location: { file: FILE, line: 15, column: 9 },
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
          location: { file: FILE, line: 33, column: 9 },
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
        location: { file: FILE, line: 28, column: 7 },
        ...REFERENCE,
        wall: 0,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(faults.some(({ segments }) => segments.includes("wall")));
  });
});

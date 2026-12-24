import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE =
  "src/models/architecture/structure/AutoMovieArchetypeFloorHazardPatch.test.ts";
const REFERENCE = AutoMovieArchetypeFloorHazardPatch.REFERENCE;

const idsOf = (declaration: IAutoMovieModelDeclaration): readonly string[] =>
  requireArchetypeFixture(
    compiler.model.compile(declaration),
  ).model.affordances.map(({ id }) => id);

describe("AutoMovieArchetypeFloorHazardPatch", (): void => {
  test("gives water its outline and a sign its carrying bar", (): void => {
    const water = idsOf(
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: FILE, line: 21, column: 7 },
        kind: "puddle",
        ...REFERENCE.puddle,
      }),
    );
    const sign = idsOf(
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: FILE, line: 28, column: 7 },
        kind: "wetFloorSign",
        ...REFERENCE.wetFloorSign,
      }),
    );
    assert.deepEqual([...water].sort(), ["center", "perimeter"]);
    assert.deepEqual(sign, ["signGrip"]);
  });

  test("publishes the stated friction and reports an unstated one", (): void => {
    for (const kind of ["puddle", "wetFloorPatch"] as const) {
      const friction = {
        against: "leather",
        static: 0.3,
        kinetic: 0.2,
        source: "Authored for this test.",
      } as const;
      const model = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeFloorHazardPatch.create({
            location: { file: FILE, line: 48, column: 11 },
            kind,
            ...REFERENCE[kind],
            friction: [...REFERENCE[kind].friction, friction],
          }),
        ),
      );
      for (const part of publishedParts({ compiler, publication: model }, "water")) {
        const read = (against: "rubber" | "leather" | "wood") =>
          compiler.model.product(model, { type: "friction", part, against });
        const rubber = requireArchetypeFixture(read("rubber"));
        assert.equal(rubber.static, 0.7);
        assert.equal(rubber.kinetic, 0.5);
        const leather = requireArchetypeFixture(read("leather"));
        assert.equal(leather.static, friction.static);
        assert.equal(leather.kinetic, friction.kinetic);
        assert.ok(!read("wood").success);
      }
    }
  });

  test("names the measurement that is not positive", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: FILE, line: 40, column: 7 },
        kind: "puddle",
        ...REFERENCE.puddle,
        thickness: 0,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ segments }) => segments.includes("thickness")),
    );
  });
});

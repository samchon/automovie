import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";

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

  test("names the measurement that is not positive", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeFloorHazardPatch.create({
        location: { file: FILE, line: 40, column: 7 },
        kind: "puddle",
        ...REFERENCE.puddle,
        thickness: 0,
      }),
    );
    assert.ok(!built.success);
    assert.ok(
      built.errors.some(({ segments }) => segments.includes("thickness")),
    );
  });
});

import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeTurnstile } from "./AutoMovieArchetypeTurnstile";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/architecture/interior/AutoMovieArchetypeTurnstile.test.ts";
const REFERENCE = AutoMovieArchetypeTurnstile.REFERENCE;

const idsOf = (declaration: IAutoMovieModelDeclaration): readonly string[] =>
  requireArchetypeFixture(
    compiler.model.compile(declaration),
  ).model.affordances.map(({ id }) => id);

describe("AutoMovieArchetypeTurnstile", (): void => {
  test("gives a tripod one turning barrier and a flap gate two leaves", (): void => {
    const tripod = idsOf(
      AutoMovieArchetypeTurnstile.create({
        location: { file: FILE, line: 20, column: 7 },
        kind: "tripod",
        ...REFERENCE.tripod,
      }),
    );
    const flap = idsOf(
      AutoMovieArchetypeTurnstile.create({
        location: { file: FILE, line: 27, column: 7 },
        kind: "flap",
        ...REFERENCE.flap,
      }),
    );
    assert.ok(tripod.includes("barrierArm"));
    assert.ok(!tripod.includes("leftPaddleLeaf"));
    assert.ok(flap.includes("leftPaddleLeaf"));
    assert.ok(flap.includes("rightPaddleLeaf"));
    assert.ok(!flap.includes("barrierArm"));
  });

  test("names the measurement that is not positive", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeTurnstile.create({
        location: { file: FILE, line: 42, column: 7 },
        kind: "tripod",
        ...REFERENCE.tripod,
        armLength: 0,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ segments }) => segments.includes("armLength")),
    );
  });
});

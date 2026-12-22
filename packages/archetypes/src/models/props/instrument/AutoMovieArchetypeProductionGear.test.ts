import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeProductionGear } from "./AutoMovieArchetypeProductionGear";

const { REFERENCE } = AutoMovieArchetypeProductionGear;
const KINDS = ["clapperboard", "boomPole", "tripodCameraRig"] as const;

const gear = (
  kind: AutoMovieArchetypeProductionGear.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypeProductionGear.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeProductionGear.create({
    location: {
      file: "src/models/props/instrument/AutoMovieArchetypeProductionGear.test.ts",
      line: 17,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeProductionGear", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      assert.ok(compiles(gear(kind, REFERENCE[kind])), kind);
  });

  test("refuses the measures of another kind", (): void => {
    assert.ok(!compiles(gear("clapperboard", REFERENCE.boomPole)));
  });

  test("refuses to draw the inner tube out of the outer one", (): void => {
    const pole = { ...REFERENCE.boomPole, extension: 1.3 };
    assert.ok(!compiles(gear("boomPole", pole)));
  });
});

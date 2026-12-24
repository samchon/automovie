import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCameraStand } from "./AutoMovieArchetypeCameraStand";

const { tripod, ringLightStand } = AutoMovieArchetypeCameraStand.REFERENCE;

const stand = (
  kind: AutoMovieArchetypeCameraStand.Kind,
  dimensions: Partial<Record<AutoMovieArchetypeCameraStand.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeCameraStand.create({
    location: {
      file: "src/models/props/equipment/AutoMovieArchetypeCameraStand.test.ts",
      line: 14,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeCameraStand", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(stand("tripod", tripod)));
    assert.ok(compiles(stand("ringLightStand", ringLightStand)));
  });

  test("reports a ring on the plain tripod", (): void => {
    assert.ok(!compiles(stand("tripod", ringLightStand)));
  });

  test("reports a ring light without its ring", (): void => {
    assert.ok(!compiles(stand("ringLightStand", tripod)));
  });
});

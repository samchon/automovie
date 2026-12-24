import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeProductionGear } from "./AutoMovieArchetypeProductionGear";

const { REFERENCE } = AutoMovieArchetypeProductionGear;
const KINDS = ["clapperboard", "boomPole", "tripodCameraRig"] as const;
const LEG_JOINTS = [0, 1, 2].flatMap((leg) => [
  `legFold${leg}`,
  `legSection${leg}`,
]);
const location = {
  file: "src/models/props/instrument/AutoMovieArchetypeProductionGear.test.ts",
  line: 28,
  column: 3,
};

const gear = (
  kind: AutoMovieArchetypeProductionGear.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypeProductionGear.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeProductionGear.create({
    location,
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

  test("folds and shortens the three legs of the rig", (): void => {
    const rig = gear("tripodCameraRig", REFERENCE.tripodCameraRig);
    const { model } = requireArchetypeFixture(compiler.model.compile(rig));
    const joints = model.affordances
      .map(({ id }) => id)
      .filter((id) => id.startsWith("leg"));
    assert.deepEqual(new Set(joints), new Set(LEG_JOINTS));
  });

  test("takes the build an author states and keeps the rest", (): void => {
    const { BUILD } = AutoMovieArchetypeProductionGear;
    const wide = AutoMovieArchetypeProductionGear.create({
      location,
      kind: "tripodCameraRig",
      ...REFERENCE.tripodCameraRig,
      build: { leg: { ...BUILD.leg, pivot: 8 } },
    });
    assert.ok(!compiles(wide), "the feet stand inside the pivots");
  });

  test("refuses to draw the inner tube out of the outer one", (): void => {
    const pole = { ...REFERENCE.boomPole, extension: 1.3 };
    assert.ok(!compiles(gear("boomPole", pole)));
  });
});

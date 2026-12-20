import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeLadle.test.ts",
  line: 15,
  column: 1,
} as const;

/** Rösle's hook ladle: 320 mm overall, a 9 cm bowl and 0.218 kg (roesle.com). */
const LENGTH: number = 0.32;
const BOWL: number = 0.09;
const MASS: number = 0.218;

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeLadle", (): void => {
  test("builds Rösle's hook ladle unseeded, the bowl beyond the handle and its far side at the overall length", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLadle.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.ladle.gripDiameter,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const bowl = archetypeExtent(reader, "y", ["bowl"]);
    assert.ok(Math.abs(bowl.high - LENGTH) <= 1e-12, "the bowl's far side");
    assert.ok(
      Math.abs(bowl.low - (LENGTH - BOWL)) <= 1e-12,
      "the bowl's near side",
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "z", ["bowl"]).size - BOWL) <= 1e-12,
      "the bowl's diameter",
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", ["handle"]).high - (LENGTH - BOWL)) <=
        1e-12,
      "the handle runs to the bowl",
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "y").low) <= 1e-12,
      "the handle's end at Y zero",
    );
    assert.ok(
      Math.abs(publication.model.properties!.mass - MASS) <= 1e-12,
      "Rösle's weight",
    );
  });

  test("opens the bowl toward +Z at its rim and pinches the handle facing -Z", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLadle.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.ladle.gripDiameter,
        }),
      ),
    );
    const face = publication.model.affordances.find(({ id }) => id === "face");
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    assert.ok(face !== undefined && grip !== undefined);
    near(
      face.frame.translation,
      { x: 0, y: LENGTH - BOWL / 2, z: BOWL / 2 },
      "the bowl's top",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: 0, z: 1 },
      "opening along +Z",
    );
    assert.equal(face.direction, "normal");
    assert.equal(grip.grip, "precision");
    near(
      AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: 0, z: -1 },
      "the grip faces -Z",
    );
  });
});

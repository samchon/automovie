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
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";

const LOCATION = {
  file: "src/models/props/tool/AutoMovieArchetypeTableKnife.test.ts",
  line: 15,
  column: 1,
} as const;

/**
 * Each read knife's length, blade, blade width and weight: Eichenlaub's
 * Altdeutsch table knife (scharferladen.de) and Robert Welch's Malvern table
 * knife (johnlewis.com).
 */
const KNIVES = [
  ["eichenlaub", 0.225, 0.125, 0.017, 0.06],
  ["robertWelch", 0.246, 0.12, 0.021, 0.13],
] satisfies [
  NonNullable<AutoMovieArchetypeTableKnife.IParams["model"]>,
  number,
  number,
  number,
  number,
][];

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

describe("AutoMovieArchetypeTableKnife", (): void => {
  test("draws each read knife whole, its blade beyond the handle", (): void => {
    for (const [model, length, blade, width, mass] of KNIVES) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeTableKnife.create(
            {
              location: LOCATION,
              model,
              gripDiameter: TOOL_INPUTS.knife.gripDiameter,
            },
            1,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const drawn = archetypeExtent(reader, "y", ["blade"]);
      assert.ok(Math.abs(drawn.high - length) <= 1e-12, `${model} length`);
      assert.ok(Math.abs(drawn.size - blade) <= 1e-12, `${model} blade`);
      assert.ok(
        Math.abs(archetypeExtent(reader, "z", ["blade"]).size - width) <= 1e-12,
        `${model} blade width`,
      );
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "y", ["handle"]).high - (length - blade),
        ) <= 1e-12,
        `${model} handle`,
      );
      assert.ok(
        Math.abs(publication.model.properties!.mass - mass) <= 1e-12,
        `${model} weight`,
      );
    }
  });

  test("lays the cutting edge on the blade's +Z side at mid-blade over the blade's length", (): void => {
    for (const [model, length, blade] of KNIVES) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeTableKnife.create(
            {
              location: LOCATION,
              model,
              gripDiameter: TOOL_INPUTS.knife.gripDiameter,
            },
            1,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const face = publication.model.affordances.find(({ id }) => id === "face");
      const grip = publication.model.affordances.find(({ id }) => id === "grip");
      assert.ok(face !== undefined && grip !== undefined);
      near(
        face.frame.translation,
        {
          x: 0,
          y: length - blade / 2,
          z: archetypeExtent(reader, "z", ["blade"]).high,
        },
        `${model} mid-blade`,
      );
      near(
        AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        { x: 0, y: 0, z: 1 },
        `${model} out along +Z`,
      );
      near(
        AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
        { x: 0, y: 1, z: 0 },
        `${model} along the blade`,
      );
      assert.equal(face.kind, "ledge");
      assert.ok(
        face.length !== undefined && Math.abs(face.length - blade) <= 1e-12,
        `${model} the blade's length`,
      );
      assert.equal(grip.grip, "precision");
    }
  });
});

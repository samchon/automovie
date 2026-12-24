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
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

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
  test("rounds the tip from the edge to the back and thins the blade to its edge, at the author's sizes too", (): void => {
    for (const own of [
      { model: "robertWelch" },
      {
        length: 0.21,
        blade: 0.11,
        bladeWidth: 0.02,
        bladeThickness: 0.0015,
        mass: 0.07,
      },
    ] as const) {
      const declaration = AutoMovieArchetypeTableKnife.create({
        location: LOCATION,
        gripDiameter: TOOL_INPUTS.knife.gripDiameter,
        ...own,
      });
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const size = publication.model.dimensions;
      for (const [name, value] of Object.entries(own))
        if (name !== "model") assert.equal(size[name], value, name);
      const count = crossedFaces(declaration);
      /** Faces met across the blade, by shares of its width from the tip and edge. */
      const across = (down: number, back: number, x = 0.01): number => {
        const y: number = size.length! - down * size.bladeWidth!;
        const z: number = (0.5 - back) * size.bladeWidth!;
        return count(["blade"], { x: -x, y, z }, { x, y, z });
      };
      assert.ok(across(1.5, 0.1) >= 2, "the edge runs straight below the tip");
      assert.equal(across(0.1, 0.1), 0, "the edge has curved away at the tip");
      assert.ok(across(0.1, 0.9) >= 2, "the back runs on to the tip");
      // A quarter of the back's thickness off the middle lies in the back only.
      const quarter: number = 0.25 * size.bladeThickness!;
      const beside = (back: number): number => {
        const y: number = size.length! - 2 * size.bladeWidth!;
        const z: number = (0.5 - back) * size.bladeWidth!;
        return count(["blade"], { x: quarter, y, z }, { x: 0.01, y, z });
      };
      assert.equal(beside(0.9), 1, "a ray from inside the back leaves it once");
      assert.equal(beside(0.1), 0, "it starts beside the thin edge");
    }
    const faulty = compiler.model.compile(
      AutoMovieArchetypeTableKnife.create({
        location: LOCATION,
        gripDiameter: TOOL_INPUTS.knife.gripDiameter,
        model: "eichenlaub",
        blade: 0.015,
      }),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ reason }) => reason.includes("straight edge")),

    );
  });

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

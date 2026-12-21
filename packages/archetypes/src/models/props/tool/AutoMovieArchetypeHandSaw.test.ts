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
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";

const LOCATION = {
  file: "src/models/props/tool/AutoMovieArchetypeHandSaw.test.ts",
  line: 15,
  column: 1,
} as const;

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

function saw(blade: number) {
  const { kind: _kind, ...sawInputs } = TOOL_INPUTS.saw;
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeHandSaw.create({
        location: LOCATION,
        ...sawInputs,
        blade,
        length: blade + 0.09,
      }),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const {
    length,
    blade: resolvedBlade,
    mass,
  } = publication.model.dimensions;
  assert.ok(
    length !== undefined && resolvedBlade !== undefined && mass !== undefined,
    `${blade}`,
  );
  return { publication, reader, length, blade: resolvedBlade, mass };
}

describe("AutoMovieArchetypeHandSaw", (): void => {
  test("runs the blade from the heel to the authored length at the stated mass", (): void => {
    for (const size of [0.45, 0.525, 0.6]) {
      const { publication, reader, length, blade, mass } = saw(size);
      const run = archetypeExtent(reader, "y", ["blade"]);
      assert.ok(
        Math.abs(run.high - length) <= 1e-12 &&
          Math.abs(run.size - blade) <= 1e-12,
        `${size} blade`,
      );
      assert.ok(
        Math.abs(publication.model.properties!.mass - mass) <= 1e-12,
        `${size} mass`,
      );
    }
  });

  test("sets the grip across the heel's middle, square to the line to the tooth line's middle", (): void => {
    for (const size of [0.45, 0.525, 0.6]) {
      const { publication, length, blade } = saw(size);
      const grip = publication.model.affordances.find(({ id }) => id === "grip");
      const face = publication.model.affordances.find(({ id }) => id === "face");
      assert.ok(grip !== undefined && face !== undefined);
      near(
        grip.frame.translation,
        { x: 0, y: (length - blade) / 2, z: 0 },
        `${size} grip`,
      );
      const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        grip.frame.rotation,
        { x: 1, y: 0, z: 0 },
      );
      const hang: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        face.frame.translation,
        grip.frame.translation,
      );
      assert.ok(
        Math.abs(AutoMovieGeometryVector3.dot(along, hang)) <= 1e-12,
        `${size} square to the hang`,
      );
      near(
        AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        { x: 1, y: 0, z: 0 },
        `${size} taken from the side`,
      );
      assert.equal(grip.grip, "power");
    }
  });

  test("cuts with the tooth line along +Z at the blade's middle over its length", (): void => {
    for (const size of [0.45, 0.525, 0.6]) {
      const { publication, reader, length, blade } = saw(size);
      const face = publication.model.affordances.find(({ id }) => id === "face");
      assert.ok(face !== undefined);
      const edge: number = archetypeExtent(reader, "z", ["blade"]).high;
      near(
        face.frame.translation,
        { x: 0, y: length - blade / 2, z: edge },
        `${size} tooth line`,
      );
      near(
        AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        { x: 0, y: 0, z: 1 },
        `${size} facing +Z`,
      );
      assert.equal(face.symmetry, undefined);
      assert.ok(
        face.length !== undefined && Math.abs(face.length - blade) <= 1e-12,
        `${size} the blade's length`,
      );
    }
  });
});

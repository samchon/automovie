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
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeSpoon.test.ts",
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

describe("AutoMovieArchetypeSpoon", (): void => {
  test("ends the bowl's outer rim at the authored length, the handle from the origin up to the bowl", (): void => {
    for (const length of [0.13, 0.15, 0.17]) {
      const { kind: _kind, ...spoonInputs } = TOOL_INPUTS.spoon;
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSpoon.create({
            location: LOCATION,
            ...spoonInputs,
            length,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const {
        length: resolvedLength,
        gripDiameter,
        mass,
      } = publication.model.dimensions;
      assert.ok(
        resolvedLength !== undefined &&
          gripDiameter !== undefined &&
          mass !== undefined,
        `${length}`,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "y").high - resolvedLength) <= 1e-12,
        `${length} length`,
      );
      const handle = archetypeExtent(reader, "y", ["handle"]);
      assert.ok(Math.abs(handle.low) <= 1e-12, `${length} the butt at the origin`);
      assert.ok(
        Math.abs(handle.high - archetypeExtent(reader, "y", ["bowl"]).low) <=
          1e-12,
        `${length} up to the bowl`,
      );
      assert.ok(
        Math.abs(archetypeExtent(reader, "x", ["handle"]).size - gripDiameter) <=
          1e-12,
        `${length} grip diameter`,
      );
      assert.ok(
        Math.abs(publication.model.properties!.mass - mass) <= 1e-12,
        `${length} mass`,
      );
    }
  });

  test("faces the bowl's hollow toward +Z over the bowl's middle and holds the handle in a precision grip", (): void => {
    const { kind: _kind, ...spoonInputs } = TOOL_INPUTS.spoon;
    for (const length of [0.13, 0.15, 0.17]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeSpoon.create({
            location: LOCATION,
            ...spoonInputs,
            length,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const bowl = archetypeExtent(reader, "y", ["bowl"]);
      const face = publication.model.affordances.find(({ id }) => id === "face");
      const grip = publication.model.affordances.find(({ id }) => id === "grip");
      assert.ok(face !== undefined && grip !== undefined);
      assert.ok(
        Math.abs(face.frame.translation.y - (bowl.low + bowl.high) / 2) <= 1e-12,
        `${length} over the bowl's middle`,
      );
      assert.ok(
        Math.abs(
          face.frame.translation.z - archetypeExtent(reader, "z", ["bowl"]).high,
        ) <= 1e-12,
        `${length} on the bowl's top`,
      );
      near(
        AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        { x: 0, y: 0, z: 1 },
        `${length} toward +Z`,
      );
      assert.equal(face.direction, "normal");
      assert.equal(face.symmetry, undefined);
      assert.equal(grip.grip, "precision");
    }
  });
});

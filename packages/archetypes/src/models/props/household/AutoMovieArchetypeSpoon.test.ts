import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TOOL_INPUTS } from "../../../executable/cases/internal/TOOL_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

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
  test("ends the bowl at the authored length and opens it toward +Z, the handle from the origin up to it", (): void => {
    const { kind: _kind, ...spoonInputs } = TOOL_INPUTS.spoon;
    const publication = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeSpoon.create({ ...spoonInputs, length: 0.17 }),
      ),
    );
    const reader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const { gripDiameter, mass } = publication.model.dimensions;
    assert.ok(gripDiameter !== undefined && mass !== undefined);
    assert.ok(Math.abs(archetypeExtent(reader, "y").high - 0.17) <= 1e-12);
    const handle = archetypeExtent(reader, "y", ["handle"]);
    const bowl = archetypeExtent(reader, "y", ["bowl"]);
    assert.ok(Math.abs(handle.low) <= 1e-12, "the butt at the origin");
    assert.ok(Math.abs(handle.high - bowl.low) <= 1e-12, "up to the bowl");
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["handle"]).size - gripDiameter) <=
        1e-12,
      "grip diameter",
    );
    assert.ok(Math.abs(publication.model.properties!.mass - mass) <= 1e-12);

    const face = publication.model.affordances.find(({ id }) => id === "face");
    assert.ok(face !== undefined);
    assert.ok(
      Math.abs(face.frame.translation.y - (bowl.low + bowl.high) / 2) <= 1e-12,
      "the hollow over the bowl's middle",
    );
    assert.ok(
      Math.abs(
        face.frame.translation.z - archetypeExtent(reader, "z", ["bowl"]).high,
      ) <= 1e-12,
      "the hollow on the bowl's top",
    );
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: 0, z: 1 },
      "the hollow toward +Z",
    );
  });

  test("holds a hollow in a round bowl and in an oval one of the author's sizes", (): void => {
    const { kind: _kind, ...spoonInputs } = TOOL_INPUTS.spoon;
    for (const own of [
      {},
      {
        length: 0.2,
        bowl: 0.065,
        bowlWidth: 0.044,
        bowlDepth: 0.011,
        sheet: 0.0012,
        gripLength: 0.09,
      },
    ]) {
      const declaration = AutoMovieArchetypeSpoon.create({
        ...spoonInputs,
        ...own,
      });
      const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
      const reader = requireArchetypeFixture(
        archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const size = publication.model.dimensions;
      for (const [name, value] of Object.entries(own)) assert.equal(size[name], value, name);
      for (const [axis, extent] of [
        ["x", size.bowlWidth!],
        ["y", size.bowl!],
        ["z", size.bowlDepth!],
      ] as const)
        assert.ok(
          Math.abs(archetypeExtent(reader, axis, ["bowl"]).size - extent) <= 1e-9,
          axis,
        );
      const y: number = size.length! - 0.5 * size.bowl! + 0.002;
      const count = crossedFaces(declaration);
      assert.equal(
        count(["bowl"], { x: 0.003, y, z: 0.1 }, { x: 0.003, y, z: -0.1 }),
        2,
        "the bowl's floor alone",
      );
      const under: number = -0.4 * size.bowlDepth!;
      assert.equal(
        count(["bowl"], { x: -0.1, y, z: under }, { x: 0.1, y, z: under }),
        4,
        "two walls round a hollow",
      );
    }
    const faulty = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeSpoon.create({
        ...spoonInputs,
        bowlDepth: 0.0015,
      }),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ reason }) => reason.includes("deeper than its wall")),

    );
  });
});

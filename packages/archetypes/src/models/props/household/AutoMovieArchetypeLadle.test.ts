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
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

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
      Math.abs(archetypeExtent(reader, "x", ["bowl"]).size - BOWL) <= 1e-12,
      "the bowl's diameter",
    );
    const depth = archetypeExtent(reader, "z", ["bowl"]);
    assert.ok(
      Math.abs(depth.high) <= 1e-12 && Math.abs(depth.low + BOWL / 2) <= 1e-12,
      "half a ball under the rim at the handle's middle",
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
      { x: 0, y: LENGTH - BOWL / 2, z: 0 },
      "the middle of the bowl's rim",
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

  test("holds a hollow in a bowl of the author's sizes and hangs by its hook", (): void => {
    for (const own of [
      {},
      {
        length: 0.26,
        bowl: 0.07,
        bowlWidth: 0.08,
        bowlDepth: 0.025,
        sheet: 0.0015,
        hook: 0.02,
        mass: 0.15,
      },
    ]) {
      const declaration = AutoMovieArchetypeLadle.create({
        location: LOCATION,
        gripDiameter: TOOL_INPUTS.ladle.gripDiameter,
        ...own,
      });
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const size = publication.model.dimensions;
      for (const [name, value] of Object.entries(own)) assert.equal(size[name], value, name);
      const y: number = size.length! - 0.5 * size.bowl!;
      const count = crossedFaces(declaration);
      assert.equal(
        count(["bowl"], { x: 0.003, y: y + 0.002, z: 0.1 }, { x: 0.003, y: y + 0.002, z: -0.1 }),
        2,
        "from above one meets the floor of the bowl only",
      );
      const under: number = -0.4 * size.bowlDepth!;
      assert.equal(
        count(["bowl"], { x: -0.1, y: y + 0.002, z: under }, { x: 0.1, y: y + 0.002, z: under }),
        4,
        "across the bowl one meets two walls",
      );
      const hook = archetypeExtent(reader, "z", ["hook"]);
      assert.ok(
        Math.abs(hook.low + 2 * size.hook! + 0.5 * size.gripDiameter!) <= 1e-4,
        "the hook turns back by twice its radius",
      );
      assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-9, "from Y zero");
      assert.ok(
        Math.abs(archetypeExtent(reader, "y").high - size.length!) <= 1e-9,
        "to the length",
      );
    }
    for (const [change, reason] of [
      [{ sheet: 0.05 }, "deeper than its wall"],
      [{ hook: 0.24 }, "leave a handle"],
    ] as const) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeLadle.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.ladle.gripDiameter,
          ...change,
        }),
      );
      assert.ok(
        requireDrawnFaults(faulty).some((error) => error.reason.includes(reason)),

        reason,
      );
    }
  });
});

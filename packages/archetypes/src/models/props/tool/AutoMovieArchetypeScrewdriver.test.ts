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
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/tool/AutoMovieArchetypeScrewdriver.test.ts",
  line: 16,
  column: 1,
} as const;

/** Klein Tools 603-4: 8.25 in overall, a 4 in shank and 4 oz (kleintools.com). */
const LENGTH: number = 8.25 * AutoMovieArchetypeUnits.INCH;
const SHANK: number = 4 * AutoMovieArchetypeUnits.INCH;
const MASS: number = 4 * AutoMovieArchetypeUnits.OUNCE;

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

describe("AutoMovieArchetypeScrewdriver", (): void => {
  test("cuts a cross or a slot at the tip of a shank of the author's sizes", (): void => {
    for (const own of [
      {},
      {
        length: 0.3,
        blade: 0.2,
        mass: 0.18,
        shankDiameter: 0.008,
        tipLength: 0.01,
        tipThickness: 0.0016,
      },
    ])
      for (const tip of ["cross", "slot"] as const) {
        const declaration = AutoMovieArchetypeScrewdriver.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.screwdriver.gripDiameter,
          tip,
          ...own,
        });
        const publication = requireArchetypeFixture(compiler.model.compile(declaration));
        const reader = requireArchetypeFixture(
          compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
        );
        const size = publication.model.dimensions;
        for (const [name, value] of Object.entries(own)) assert.equal(size[name], value, name);
        const blade = archetypeExtent(reader, "y", ["tip"]);
        assert.ok(Math.abs(blade.high - size.length!) <= 1e-9, `${tip} ends the length`);
        assert.ok(Math.abs(blade.size - size.tipLength!) <= 1e-9, `${tip} length`);
        const count = crossedFaces(declaration);
        const parts = tip === "cross" ? ["shank", "tip", "tipAcross"] : ["shank", "tip"];
        const y: number = size.length! - 0.5 * size.tipLength!;
        const far: number = 0.3 * size.shankDiameter!;
        const down = (x: number, z: number): number =>
          count(parts, { x, y, z: z - 0.02 }, { x, y, z: z + 0.02 });
        assert.ok(down(far, 0) >= 2, `${tip} has a blade along X`);
        const beside: number = count(
          parts,
          { x: -0.02, y, z: far },
          { x: 0.02, y, z: far },
        );
        if (tip === "cross") assert.ok(beside >= 2, "a cross has one along Z too");
        else assert.equal(beside, 0, "a slot has none along Z");
        assert.equal(
          count(parts, { x: far, y, z: far }, { x: 0.02, y, z: 0.02 }),
          0,
          `${tip} is cut away between its blades`,
        );
      }
    for (const [change, reason] of [
      [{ blade: 0.3 }, "leaves a handle"],
      [{ shankDiameter: 0.04 }, "enters the handle"],
      [{ tipThickness: 0.006 }, "cut from the shank"],
    ] as const) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeScrewdriver.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.screwdriver.gripDiameter,
          ...change,
        }),
      );
      assert.ok(
        requireDrawnFaults(faulty).some((error) => error.reason.includes(reason)),

        reason,
      );
    }
  });

  test("builds Klein's 603-4 unseeded, the shank from the handle's top to the overall length", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScrewdriver.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.screwdriver.gripDiameter,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const shank = archetypeExtent(reader, "y", ["shank"]);
    assert.ok(Math.abs(shank.high - LENGTH) <= 1e-12, "the tip");
    assert.ok(Math.abs(shank.low - (LENGTH - SHANK)) <= 1e-12, "the shank's root");
    const handle = archetypeExtent(reader, "y", ["handle"]);
    assert.ok(
      Math.abs(handle.low) <= 1e-12 &&
        Math.abs(handle.high - (LENGTH - SHANK)) <= 1e-12,
      "the handle from Y zero to the shank",
    );
    assert.ok(
      Math.abs(publication.model.properties!.mass - MASS) <= 1e-12,
      "Klein's weight",
    );
  });

  test("points the working face out of the tip and wraps a power grip round the handle", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeScrewdriver.create({
          location: LOCATION,
          gripDiameter: TOOL_INPUTS.screwdriver.gripDiameter,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const face = publication.model.affordances.find(({ id }) => id === "face");
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    assert.ok(face !== undefined && grip !== undefined);
    near(face.frame.translation, { x: 0, y: LENGTH, z: 0 }, "the tip");
    near(
      AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 0, y: 1, z: 0 },
      "out along +Y",
    );
    assert.equal(face.direction, "along");
    assert.equal(face.symmetry, "round");
    const diameter: number | undefined =
      publication.model.dimensions.gripDiameter;
    assert.equal(grip.grip, "power");
    assert.ok(
      diameter !== undefined &&
        grip.aperture !== undefined &&
        Math.abs(grip.aperture - diameter) <= 1e-12,
      "round the handle",
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["handle"]).size - diameter) <=
        1e-12,
      "the handle's diameter",
    );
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

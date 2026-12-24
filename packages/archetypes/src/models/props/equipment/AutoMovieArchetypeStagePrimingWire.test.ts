import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeStagePrimingWire } from "./AutoMovieArchetypeStagePrimingWire";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeStagePrimingWire.test.ts",
  line: 16,
  column: 1,
} as const;

/**
 * The 1862 Ordnance Manual, p. 134: iron wire 0.175 in through, a 2 in ring, a
 * field gun's 8 in stem, a garrison gun's 14 in stem weighing 0.08 lb.
 */
const INCH: number = AutoMovieArchetypeUnits.INCH;
const WIRE: number = 0.175 * INCH;
const RING: number = 2 * INCH;
const LENGTH = (stem: number): number => stem + Math.PI * (RING - WIRE);
const FIELD_MASS: number =
  (0.08 * AutoMovieArchetypeUnits.POUND * LENGTH(8 * INCH)) / LENGTH(14 * INCH);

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

describe("AutoMovieArchetypeStagePrimingWire", (): void => {
  test("weighs the authored field wire mass", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStagePrimingWire.create(
          { location: LOCATION, mass: FIELD_MASS },
          1,
        ),
      ),
    );
    assert.ok(
      Math.abs(publication.model.properties!.mass - FIELD_MASS) <= 1e-15,
      `${publication.model.properties!.mass} is not ${FIELD_MASS}`,
    );
  });

  test("runs the stem from the ring's top to the 10 in point, both of the iron wire", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStagePrimingWire.create(
          { location: LOCATION, mass: FIELD_MASS },
          1,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const ring = archetypeExtent(reader, "y", ["ring"]);
    const stem = archetypeExtent(reader, "y", ["stem"]);
    assert.ok(
      Math.abs(stem.low - ring.high) <= 1e-12,
      "the stem from the ring's top",
    );
    assert.ok(
      Math.abs(stem.size - 8 * INCH) <= 1e-12,
      "the field gun's 8 in stem",
    );
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["ring"]).size - WIRE) <= 1e-12,
      "the ring's wire",
    );
    const ringParts = publication.model.parts.filter(({ name }) => name === "ring");
    assert.ok(
      ringParts.length > 0 &&
        ringParts.every(({ id }) => publication.model.surfaces[id] === "steel"),
    );
    assert.equal(publication.model.surfaces.stem, "steel");
  });

  test("sharpens the stem and takes a garrison gun's longer wire", (): void => {
    for (const own of [
      {},
      { length: 16 * INCH, wire: 0.2 * INCH, ring: 2.5 * INCH, pointLength: INCH },
    ]) {
      const declaration = AutoMovieArchetypeStagePrimingWire.create({
        location: LOCATION,
        mass: FIELD_MASS,
        ...own,
      });
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const size = publication.model.dimensions;
      for (const [name, value] of Object.entries(own)) assert.equal(size[name], value, name);
      const count = crossedFaces(declaration);
      const across = (below: number, z: number): number => {
        const y: number = size.length! - below;
        return count(["stem"], { x: -0.02, y, z }, { x: 0.02, y, z });
      };
      const off: number = 0.3 * size.wire!;
      assert.equal(across(1.5 * size.pointLength!, off), 2, "the full wire");
      assert.equal(across(0.1 * size.pointLength!, off), 0, "the point is thinner");
      assert.equal(across(0.1 * size.pointLength!, 0), 2, "and runs up the middle");
    }
    const faulty = compiler.model.compile(
      AutoMovieArchetypeStagePrimingWire.create({
        location: LOCATION,
        mass: FIELD_MASS,
        length: 2.5 * INCH,
      }),
    );
    assert.ok(
      requireDrawnFaults(faulty).some(({ reason }) => reason.includes("leave a stem")),

    );
  });

  test("pinches the ring at its middle in a precision grip and points the face out of the stem's tip", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStagePrimingWire.create(
          { location: LOCATION, mass: FIELD_MASS },
          1,
        ),
      ),
    );
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    const face = publication.model.affordances.find(({ id }) => id === "face");
    assert.ok(grip !== undefined && face !== undefined);
    assert.equal(grip.grip, "precision");
    near(grip.frame.translation, { x: 0, y: RING / 2, z: 0 }, "the ring's middle");
    near(
      AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      { x: 1, y: 0, z: 0 },
      "taken from the side",
    );
    assert.ok(
      grip.length !== undefined && Math.abs(grip.length - RING) <= 1e-12,
      "across the ring",
    );
    near(face.frame.translation, { x: 0, y: 10 * INCH, z: 0 }, "the point");
    assert.equal(face.direction, "along");
  });
});

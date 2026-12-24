import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeCleaning } from "./AutoMovieArchetypeCleaning";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeCleaning.test.ts",
  line: 11,
  column: 1,
} as const;

describe("AutoMovieArchetypeCleaning", (): void => {
  test("wipes with the underside: the face points down over the whole pad", (): void => {
    for (const kind of ["cloth", "sponge"] satisfies ("cloth" | "sponge")[]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCleaning.create(
            kind === "sponge"
              ? { location: LOCATION, ...ACCESSORY_INPUTS.cleaning.sponge }
              : { location: LOCATION, kind },
            4,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const face = publication.model.affordances.find(({ id }) => id === "face");
      assert.ok(face !== undefined);
      assert.equal(face.frame.translation.y, archetypeExtent(reader, "y").low);
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).y + 1,
        ) <= 1e-12,
      );
      assert.ok(
        Math.abs((face.width ?? 0) - archetypeExtent(reader, "x").size) <=
          1e-12,
      );
      assert.ok(
        Math.abs((face.depth ?? 0) - archetypeExtent(reader, "z").size) <=
          1e-12,
      );
    }
  });

  test("gives a sponge only where its squeeze is measured", (): void => {
    const squeeze = {
      type: "squeeze",
      area: 0.002,
      readings: [{ load: 10, depth: 0.008 }],
      greatest: 0.013,
      source: "Authored for this test.",
    } as const;
    for (const given of [undefined, squeeze]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCleaning.create(
            {
              location: LOCATION,
              ...ACCESSORY_INPUTS.cleaning.sponge,
              squeeze: given,
            },
            1,
          ),
        ),
      );
      assert.deepEqual(
        requireArchetypeFixture(
          compiler.model.product(publication, { type: "yields" }),
        ),
        given === undefined ? {} : { sponge: given },
      );
    }
  });

  test("pinches a cloth and squeezes a sponge through its thickness at mid-height", (): void => {
    for (const [kind, grip] of [
      ["cloth", "precision"],
      ["sponge", "power"],
    ] satisfies ["cloth" | "sponge", "precision" | "power"][]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCleaning.create(
            kind === "sponge"
              ? { location: LOCATION, ...ACCESSORY_INPUTS.cleaning.sponge }
              : { location: LOCATION, kind },
            1,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const y = archetypeExtent(reader, "y");
      const hold = publication.model.affordances.find(({ id }) => id === "grip");
      assert.ok(hold !== undefined);
      assert.equal(hold.grip, grip);
      assert.ok(Math.abs(hold.frame.translation.y - y.size / 2) <= 1e-12);
      assert.ok(Math.abs((hold.aperture ?? 0) - y.size) <= 1e-12);
    }
  });
});
